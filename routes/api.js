const express = require("express");
const router = express.Router();
const jwt = require("jsonwebtoken");
const Course = require("../models/Course");
const Progress = require("../models/Progress");
const User = require("../models/User");
const { 
  getTeamProgressByCourse, 
  getTeamProgressByEmployee 
} = require("../controllers/managerController");

// ==========================================
// AUTHENTICATION & JWT VERIFICATION MIDDLEWARE
// ==========================================
const protect = async (req, res, next) => {
  try {
    let token;
    
    // Read JWT from Authorization header
    if (req.headers.authorization && req.headers.authorization.startsWith("Bearer")) {
      token = req.headers.authorization.split(" ")[1];
    }

    if (!token) {
      return res.status(401).json({ success: false, message: "Not authorized, token missing" });
    }

    // Verify cryptographic signature
    const decoded = jwt.verify(token, process.env.JWT_SECRET || "fallback_secret_key_123");
    
    // Find user profile in MongoDB
    const user = await User.findById(decoded.id).select("-password");
    if (!user) {
      return res.status(401).json({ success: false, message: "Not authorized, user profile deleted" });
    }

    req.user = user;
    next();
  } catch (error) {
    return res.status(401).json({ success: false, message: "Not authorized, token invalid or expired" });
  }
};

const restrictTo = (...roles) => {
  return (req, res, next) => {
    if (!roles.includes(req.user.role)) {
      return res.status(403).json({
        success: false,
        message: `Role '${req.user.role}' is not authorized to access this resource`
      });
    }
    next();
  };
};

// ==========================================
// 1. COURSE DATA ROUTES
// ==========================================

/**
 * @route   GET /api/courses
 * @desc    Get all active courses (with category/level query filters)
 * @access  Private
 */
router.get("/courses", protect, async (req, res) => {
  try {
    const { category, level, search } = req.query;
    const filter = { isActive: true };

    if (category) filter.category = category;
    if (level) filter.level = level;
    if (search) {
      filter.$text = { $search: search };
    }

    const courses = await Course.find(filter)
      .sort({ createdAt: -1 });

    res.status(200).json({ success: true, count: courses.length, data: courses });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @route   GET /api/courses/:id
 * @desc    Get a specific course including modules and quiz schemas
 * @access  Private
 */
router.get("/courses/:id", protect, async (req, res) => {
  try {
    const course = await Course.findById(req.params.id);
    if (!course) {
      return res.status(404).json({ success: false, message: "Course not found" });
    }
    res.status(200).json({ success: true, data: course });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @route   POST /api/courses
 * @desc    Create a new course (Modules and Quiz templates included)
 * @access  Private (Admin & Manager Only)
 */
router.post("/courses", protect, restrictTo("admin", "manager"), async (req, res) => {
  try {
    const newCourse = await Course.create(req.body);
    res.status(201).json({ success: true, data: newCourse });
  } catch (error) {
    res.status(400).json({ success: false, error: error.message });
  }
});

// ==========================================
// 2. USER PROGRESS TRACKING ROUTES
// ==========================================

/**
 * @route   GET /api/progress/my-learning
 * @desc    Get all course enrollments and progress levels for the logged-in learner
 * @access  Private (Learner Only)
 */
router.get("/progress/my-learning", protect, restrictTo("learner"), async (req, res) => {
  try {
    const userId = req.user._id;
    if (!userId) {
      return res.status(400).json({ success: false, message: "Authentication required" });
    }

    const progressRecords = await Progress.find({ user: userId }).populate("course");
    res.status(200).json({ success: true, data: progressRecords });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @route   POST /api/progress/enroll/:courseId
 * @desc    Enroll a learner in a course and initialize progress document
 * @access  Private (Learner Only)
 */
router.post("/progress/enroll/:courseId", protect, restrictTo("learner"), async (req, res) => {
  try {
    const courseId = req.params.courseId;
    const userId = req.user._id;

    if (!userId) {
      return res.status(400).json({ success: false, message: "Authentication required" });
    }

    // Check if course exists
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ success: false, message: "Course not found" });
    }

    // Try to create progress entry. Unique compound index (user, course) prevents duplicates.
    const progress = await Progress.create({
      user: userId,
      course: courseId,
      completedModules: [],
      completionPercentage: 0
    });

    res.status(201).json({ success: true, message: "Enrolled successfully", data: progress });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: "You are already enrolled in this course" });
    }
    res.status(550).json({ success: false, error: error.message });
  }
});

/**
 * @route   PUT /api/progress/:courseId/complete-module
 * @desc    Mark a module as completed and update progress percentage
 * @access  Private (Learner Only)
 */
router.put("/progress/:courseId/complete-module", protect, restrictTo("learner"), async (req, res) => {
  try {
    const { moduleId } = req.body;
    const { courseId } = req.params;
    const userId = req.user._id;

    // 1. Fetch course to get modules details
    const course = await Course.findById(courseId);
    if (!course) {
      return res.status(404).json({ success: false, message: "Course not found" });
    }

    // Verify module exists inside this course
    const moduleExists = course.modules.some(mod => mod._id.toString() === moduleId);
    if (!moduleExists) {
      return res.status(400).json({ success: false, message: "Module does not belong to this course" });
    }

    // 2. Fetch active learner enrollment progress
    const progress = await Progress.findOne({ user: userId, course: courseId });
    if (!progress) {
      return res.status(404).json({ success: false, message: "Enrollment progress record not found" });
    }

    // Add module to completed array if not already present
    if (!progress.completedModules.includes(moduleId)) {
      progress.completedModules.push(moduleId);
    }

    // 3. Compute completion rate dynamically
    const totalModules = course.modules.length;
    const completedCount = progress.completedModules.length;
    progress.completionPercentage = totalModules > 0 
      ? Math.round((completedCount / totalModules) * 100) 
      : 0;

    progress.lastAccessedAt = Date.now();
    await progress.save();

    res.status(200).json({ 
      success: true, 
      message: "Module marked completed", 
      data: {
        completedModules: progress.completedModules,
        completionPercentage: progress.completionPercentage,
        isCompleted: progress.isCompleted
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @route   POST /api/progress/:courseId/submit-quiz
 * @desc    Submit a quiz attempt, record scores, check compliance
 * @access  Private (Learner Only)
 */
router.post("/progress/:courseId/submit-quiz", protect, restrictTo("learner"), async (req, res) => {
  try {
    const { answers } = req.body; // Array of correct index choices: [{ questionId, selectedOptionIndex }]
    const { courseId } = req.params;
    const userId = req.user._id;

    const course = await Course.findById(courseId);
    if (!course || course.quizzes.length === 0) {
      return res.status(404).json({ success: false, message: "Course quiz definitions not found" });
    }

    // 1. Grade quiz responses
    let score = 0;
    let totalPoints = 0;

    course.quizzes.forEach((quizQuestion, index) => {
      totalPoints += quizQuestion.points;
      
      let selectedOptionIndex = undefined;
      if (Array.isArray(answers)) {
        const userAns = answers.find(ans => 
          (ans.questionId && ans.questionId === quizQuestion._id.toString()) || 
          (ans.questionIndex !== undefined && ans.questionIndex === index)
        );
        if (userAns) {
          selectedOptionIndex = userAns.selectedOptionIndex;
        }
      } else if (answers && typeof answers === "object") {
        // Support object index-based format from client: { [questionIndex]: optionIndex }
        selectedOptionIndex = answers[index];
      }

      if (selectedOptionIndex !== undefined && Number(selectedOptionIndex) === quizQuestion.correctOptionIndex) {
        score += quizQuestion.points;
      }
    });

    const passThreshold = 1.0; // 100% to pass compliance
    const passed = (score / totalPoints) >= passThreshold;

    // 2. Fetch progress record and append results
    const progress = await Progress.findOne({ user: userId, course: courseId });
    if (!progress) {
      return res.status(404).json({ success: false, message: "Enrollment progress record not found" });
    }

    progress.quizAttempts.push({
      score,
      totalPoints,
      passed,
      attemptedAt: Date.now()
    });

    progress.lastAccessedAt = Date.now();
    await progress.save();

    res.status(200).json({
      success: true,
      data: {
        score,
        totalPoints,
        percentageScore: Math.round((score / totalPoints) * 100),
        passed,
        attemptsCount: progress.quizAttempts.length
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

// ==========================================
// 3. MANAGER INSIGHTS ROUTES
// ==========================================

/**
 * @route   GET /api/manager/insights/courses
 * @desc    Fetch aggregated progress metrics grouped by Course for subordinates
 * @access  Private (Manager Only)
 */
router.get("/manager/insights/courses", protect, restrictTo("manager"), getTeamProgressByCourse);

/**
 * @route   GET /api/manager/insights/employees
 * @desc    Fetch aggregated progress metrics grouped by Employee for subordinates
 * @access  Private (Manager Only)
 */
router.get("/manager/insights/employees", protect, restrictTo("manager"), getTeamProgressByEmployee);

/**
 * @route   GET /api/users
 * @desc    Get all seeded users (helper for switching login roles in demo)
 * @access  Public
 */
router.get("/users", async (req, res) => {
  try {
    const users = await User.find({});
    res.status(200).json({ success: true, data: users });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

/**
 * @route   POST /api/users
 * @desc    Create a new user / team member dynamically (Only managers or admins can add)
 * @access  Private (Admin & Manager Only)
 */
router.post("/users", protect, restrictTo("admin", "manager"), async (req, res) => {
  try {
    const { name, email, password, role, manager, department } = req.body;

    if (manager) {
      const managerExists = await User.findById(manager);
      if (!managerExists) {
        return res.status(404).json({ success: false, message: "Manager not found" });
      }
    }

    const newUser = await User.create({
      name,
      email,
      password: password || "password123", // Set a default password if not provided by manager
      role: role || "learner",
      manager: manager || null,
      department
    });

    res.status(201).json({ success: true, data: newUser });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: "Email already registered" });
    }
    res.status(400).json({ success: false, error: error.message });
  }
});

/**
 * @route   POST /api/auth/register
 * @desc    Self-registration portal (Supports manager code verification)
 * @access  Public
 */
router.post("/auth/register", async (req, res) => {
  try {
    const { name, email, password, manager, department, managerPasscode } = req.body;

    if (!name || !email || !password) {
      return res.status(400).json({ success: false, message: "Please provide name, email, and password" });
    }

    let resolvedRole = "learner";

    // Validate secret code if attempting to register as a manager (Reads from environment variables or defaults to welcome_manager)
    if (managerPasscode) {
      const isMatch = managerPasscode === (process.env.MANAGER_SECRET_CODE || "welcome_manager");
      if (!isMatch) {
        return res.status(401).json({ success: false, message: "Invalid Manager Secret Access Code" });
      }
      resolvedRole = "manager";
    }

    if (resolvedRole === "learner" && manager) {
      const managerExists = await User.findById(manager);
      if (!managerExists) {
        return res.status(404).json({ success: false, message: "Supervising Manager not found" });
      }
    }

    const newUser = await User.create({
      name,
      email,
      password,
      role: resolvedRole,
      manager: resolvedRole === "manager" ? null : (manager || null),
      department: department || "Product Engineering"
    });

    // Sign JWT token
    const token = jwt.sign(
      { id: newUser._id, role: newUser.role },
      process.env.JWT_SECRET || "fallback_secret_key_123",
      { expiresIn: "30d" }
    );

    res.status(201).json({
      success: true,
      message: `Registered successfully as ${resolvedRole}`,
      token,
      data: {
        _id: newUser._id,
        name: newUser.name,
        email: newUser.email,
        role: newUser.role,
        department: newUser.department,
        manager: newUser.manager
      }
    });
  } catch (error) {
    if (error.code === 11000) {
      return res.status(400).json({ success: false, message: "Email already registered" });
    }
    res.status(400).json({ success: false, error: error.message });
  }
});

/**
 * @route   POST /api/auth/login
 * @desc    Authenticate user & return credentials session
 * @access  Public
 */
router.post("/auth/login", async (req, res) => {
  try {
    const { email, password } = req.body;

    if (!email || !password) {
      return res.status(400).json({ success: false, message: "Please provide email and password" });
    }

    const user = await User.findOne({ email });
    if (!user) {
      return res.status(401).json({ success: false, message: "Invalid email or password" });
    }

    // Verify encrypted password using schema method
    const isMatch = await user.comparePassword(password);
    if (!isMatch) {
      return res.status(401).json({ success: false, message: "Invalid email or password" });
    }

    // Sign JWT token
    const token = jwt.sign(
      { id: user._id, role: user.role },
      process.env.JWT_SECRET || "fallback_secret_key_123",
      { expiresIn: "30d" }
    );

    res.status(200).json({
      success: true,
      message: "Logged in successfully",
      token,
      data: {
        _id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        department: user.department,
        manager: user.manager
      }
    });
  } catch (error) {
    res.status(500).json({ success: false, error: error.message });
  }
});

module.exports = router;
