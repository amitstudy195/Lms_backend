require("dotenv").config();
const mongoose = require("mongoose");
const connectDB = require("./config/db");
const User = require("./models/User");
const Course = require("./models/Course");
const Progress = require("./models/Progress");

const seedDatabase = async () => {
  try {
    // 1. Connect to Database
    await connectDB();

    console.log("Cleaning existing database collections...");
    await User.deleteMany({});
    await Course.deleteMany({});
    await Progress.deleteMany({});
    console.log("Database cleared successfully!");

    // 2. Create Managers
    console.log("Seeding Managers...");
    const manager = await User.create({
      name: "Marcus Vance",
      email: "marcus.vance@techcorp.com",
      role: "manager",
      password: "password123",
      department: "Product Engineering",
      isActive: true
    });
    console.log(`Seeded Manager: ${manager.name} (${manager._id})`);

    // 3. Create Learners (reporting to Marcus Vance)
    console.log("Seeding Learners...");
    const learnersData = [
      {
        name: "Sarah Jenkins",
        email: "sarah.j@techcorp.com",
        role: "learner",
        password: "password123",
        manager: manager._id,
        department: "Product Engineering",
        isActive: true
      },
      {
        name: "David Kross",
        email: "david.k@techcorp.com",
        role: "learner",
        password: "password123",
        manager: manager._id,
        department: "Product Engineering",
        isActive: true
      },
      {
        name: "Amara Okereke",
        email: "amara.o@techcorp.com",
        role: "learner",
        password: "password123",
        manager: manager._id,
        department: "Product Engineering",
        isActive: true
      }
    ];

    const learners = await User.create(learnersData);
    console.log(`Seeded ${learners.length} learners under Manager Marcus Vance.`);

    // 4. Create Courses
    console.log("Seeding Courses...");
    const coursesData = [
      {
        title: "Advanced TypeScript for Enterprise Apps",
        description: "Learn conditional types, mapped types, declaration merging, and scaling architecture patterns in TS.",
        category: "Engineering",
        level: "advanced",
        modules: [
          { title: "Introduction & Compiler Config", duration: 45, order: 1 },
          { title: "Advanced Generics & Constraints", duration: 60, order: 2 },
          { title: "Advanced Conditional Types", duration: 55, order: 3 },
          { title: "Template Literal & Mapped Types", duration: 70, order: 4 },
          { title: "Declaration Merging & Globals", duration: 50, order: 5 },
          { title: "TypeScript in Monorepos", duration: 80, order: 6 }
        ],
        quizzes: [
          {
            question: "Which keyword is used to create conditional types in TypeScript?",
            options: ["extends", "implements", "instanceof", "typeof"],
            correctOptionIndex: 0,
            points: 10
          },
          {
            question: "How do you define a type that makes all properties of T optional?",
            options: ["Partial<T>", "Readonly<T>", "Pick<T>", "Omit<T>"],
            correctOptionIndex: 0,
            points: 10
          }
        ]
      },
      {
        title: "Introduction to System Design & Architecture",
        description: "Master databases, load balancing, caching, microservices, and system scalability fundamentals.",
        category: "Architecture",
        level: "intermediate",
        modules: [
          { title: "Fundamentals of Scale & Latency", duration: 50, order: 1 },
          { title: "Load Balancers & Reverse Proxies", duration: 65, order: 2 },
          { title: "Database Sharding & Replication", duration: 75, order: 3 },
          { title: "Caching Strategies (Redis & Memcached)", duration: 60, order: 4 },
          { title: "Message Queues & Event-Driven Architecture", duration: 90, order: 5 }
        ],
        quizzes: [
          {
            question: "What is horizontal scaling?",
            options: ["Adding resources to a single node", "Adding more nodes/machines to the pool", "Scaling databases only", "Optimizing code execution"],
            correctOptionIndex: 1,
            points: 15
          }
        ]
      },
      {
        title: "UI Design Systems with Tailwind CSS",
        description: "Create accessible components, configure theme extensions, compile custom utilities, and manage styles.",
        category: "Design",
        level: "beginner",
        modules: [
          { title: "Tailwind Utility-First Core Philosophy", duration: 30, order: 1 },
          { title: "Custom Theme Configurations", duration: 45, order: 2 },
          { title: "Responsive Layouts & Dynamic Classes", duration: 50, order: 3 },
          { title: "Component Reusability & @apply Layering", duration: 45, order: 4 },
          { title: "Accessibilities, Focus States & Dark Mode", duration: 55, order: 5 }
        ],
        quizzes: [
          {
            question: "Which file configures custom styling extensions in Tailwind CSS?",
            options: ["tailwind.config.js", "postcss.config.js", "styles.css", "package.json"],
            correctOptionIndex: 0,
            points: 10
          }
        ]
      },
      {
        title: "Security Best Practices for Web Developers",
        description: "Complete checklist of OWASP Top 10 vulnerabilities, XSS defenses, CSRF tokens, and security configs.",
        category: "Security",
        level: "intermediate",
        modules: [
          { title: "Understanding Web Vulnerabilities", duration: 40, order: 1 },
          { title: "Cross-Site Scripting (XSS) Prevention", duration: 55, order: 2 },
          { title: "Cross-Site Request Forgery (CSRF) Defenses", duration: 50, order: 3 },
          { title: "Secure Headers & HTTPS Configurations", duration: 45, order: 4 },
          { title: "Database Injection & Safe SQL/ORM Queries", duration: 60, order: 5 }
        ],
        quizzes: [
          {
            question: "What does XSS stand for?",
            options: ["XML Site Scripting", "Cross-Site Scripting", "eXtra Security Shield", "Cross-Server Setup"],
            correctOptionIndex: 1,
            points: 10
          }
        ]
      }
    ];

    const courses = await Course.create(coursesData);
    console.log(`Seeded ${courses.length} courses with embedded modules/quizzes.`);

    // 5. Seed Progress Metrics (For Sarah Jenkins, ID 0)
    console.log("Seeding Enrollment Progress for Sarah Jenkins...");
    const sarah = learners[0];
    
    // Enroll Sarah in Course 1 (TypeScript) - Completed 4/6 modules (approx 67%)
    const tsCourse = courses[0];
    const completedTsModules = [
      tsCourse.modules[0]._id,
      tsCourse.modules[1]._id,
      tsCourse.modules[2]._id,
      tsCourse.modules[3]._id
    ];
    await Progress.create({
      user: sarah._id,
      course: tsCourse._id,
      completedModules: completedTsModules,
      completionPercentage: Math.round((completedTsModules.length / tsCourse.modules.length) * 100),
      lastAccessedAt: new Date(Date.now() - 2 * 60 * 60 * 1000) // 2 hours ago
    });

    // Enroll Sarah in Course 2 (System Design) - Completed 2/5 modules (40%)
    const archCourse = courses[1];
    const completedArchModules = [
      archCourse.modules[0]._id,
      archCourse.modules[1]._id
    ];
    await Progress.create({
      user: sarah._id,
      course: archCourse._id,
      completedModules: completedArchModules,
      completionPercentage: Math.round((completedArchModules.length / archCourse.modules.length) * 100),
      lastAccessedAt: new Date(Date.now() - 24 * 60 * 60 * 1000) // 1 day ago
    });

    // Enroll Sarah in Course 3 (Tailwind CSS) - Completed 5/5 modules (100% - generates certificate)
    const designCourse = courses[2];
    const completedDesignModules = designCourse.modules.map(mod => mod._id);
    const sarahDesignProgress = await Progress.create({
      user: sarah._id,
      course: designCourse._id,
      completedModules: completedDesignModules,
      completionPercentage: 100,
      lastAccessedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000) // 3 days ago
    });
    // Add quiz attempts
    sarahDesignProgress.quizAttempts.push({
      score: 10,
      totalPoints: 10,
      passed: true,
      attemptedAt: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000)
    });
    await sarahDesignProgress.save();

    // 6. Seed Progress Metrics (For David Kross, ID 1)
    console.log("Seeding Enrollment Progress for David Kross...");
    const david = learners[1];
    
    // Enroll David in TypeScript (100% completed)
    const davidTsProgress = await Progress.create({
      user: david._id,
      course: tsCourse._id,
      completedModules: tsCourse.modules.map(mod => mod._id),
      completionPercentage: 100,
      lastAccessedAt: new Date(Date.now() - 12 * 60 * 60 * 1000)
    });
    davidTsProgress.quizAttempts.push({
      score: 20,
      totalPoints: 20,
      passed: true,
      attemptedAt: new Date(Date.now() - 12 * 60 * 60 * 1000)
    });
    await davidTsProgress.save();

    // Enroll David in Security (2/5 modules: 40%)
    const secCourse = courses[3];
    const completedSecModules = [
      secCourse.modules[0]._id,
      secCourse.modules[1]._id
    ];
    await Progress.create({
      user: david._id,
      course: secCourse._id,
      completedModules: completedSecModules,
      completionPercentage: Math.round((completedSecModules.length / secCourse.modules.length) * 100),
      lastAccessedAt: new Date(Date.now() - 1 * 60 * 60 * 1000)
    });

    // 7. Seed Progress Metrics (For Amara Okereke, ID 2)
    console.log("Seeding Enrollment Progress for Amara Okereke...");
    const amara = learners[2];

    // Enroll Amara in System Design (3/5 modules: 60%)
    const completedAmaraArchModules = [
      archCourse.modules[0]._id,
      archCourse.modules[1]._id,
      archCourse.modules[2]._id
    ];
    await Progress.create({
      user: amara._id,
      course: archCourse._id,
      completedModules: completedAmaraArchModules,
      completionPercentage: Math.round((completedAmaraArchModules.length / archCourse.modules.length) * 100),
      lastAccessedAt: new Date(Date.now() - 36 * 60 * 60 * 1000)
    });

    // Enroll Amara in Security (4/5 modules: 80%)
    const completedAmaraSecModules = [
      secCourse.modules[0]._id,
      secCourse.modules[1]._id,
      secCourse.modules[2]._id,
      secCourse.modules[3]._id
    ];
    await Progress.create({
      user: amara._id,
      course: secCourse._id,
      completedModules: completedAmaraSecModules,
      completionPercentage: Math.round((completedAmaraSecModules.length / secCourse.modules.length) * 100),
      lastAccessedAt: new Date(Date.now() - 4 * 60 * 60 * 1000)
    });

    console.log("Database seeded successfully!");
    process.exit(0);
  } catch (error) {
    console.error(`Database seeding failed: ${error.message}`);
    process.exit(1);
  }
};

seedDatabase();
