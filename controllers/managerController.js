const mongoose = require("mongoose");
const User = require("../models/User");
const Progress = require("../models/Progress");

/**
 * @desc    Get aggregated course completion rates for the manager's team grouped by COURSE
 * @route   GET /api/manager/insights/courses
 * @access  Private (Manager Only)
 */
exports.getTeamProgressByCourse = async (req, res) => {
  try {
    // In a real application, req.user is set by auth middleware
    const managerId = req.user?._id || req.query.mockManagerId;

    if (!managerId) {
      return res.status(400).json({ success: false, message: "Manager ID is required" });
    }

    const teamCourseMetrics = await User.aggregate([
      // Step 1: Find all active learners directly managed by this manager
      {
        $match: {
          manager: new mongoose.Types.ObjectId(managerId),
          isActive: true
        }
      },
      // Step 2: Join with Progress collection (collection name is typically 'progresses')
      {
        $lookup: {
          from: "progresses",
          localField: "_id",
          foreignField: "user",
          as: "progress"
        }
      },
      // Step 3: Unwind progress array to process individual course records
      {
        $unwind: "$progress"
      },
      // Step 4: Join with Courses collection to fetch human-readable course titles
      {
        $lookup: {
          from: "courses",
          localField: "progress.course",
          foreignField: "_id",
          as: "courseDetails"
        }
      },
      // Step 5: Unwind course details
      {
        $unwind: "$courseDetails"
      },
      // Step 6: Group progress details by Course
      {
        $group: {
          _id: "$progress.course",
          courseTitle: { $first: "$courseDetails.title" },
          category: { $first: "$courseDetails.category" },
          enrolledEmployeesCount: { $sum: 1 },
          totalCompletionRate: { $sum: "$progress.completionPercentage" },
          completedCount: {
            $sum: { $cond: [{ $eq: ["$progress.isCompleted", true] }, 1, 0] }
          }
        }
      },
      // Step 7: Shape output and compute final averages
      {
        $project: {
          _id: 0,
          courseId: "$_id",
          courseTitle: 1,
          category: 1,
          enrolledCount: "$enrolledEmployeesCount",
          averageCompletionRate: {
            $round: [{ $divide: ["$totalCompletionRate", "$enrolledEmployeesCount"] }, 1]
          },
          completedCount: 1,
          incompleteCount: { $subtract: ["$enrolledEmployeesCount", "$completedCount"] }
        }
      },
      // Step 8: Sort results by average completion rates descending
      {
        $sort: { averageCompletionRate: -1 }
      }
    ]);

    return res.status(200).json({
      success: true,
      count: teamCourseMetrics.length,
      data: teamCourseMetrics
    });
  } catch (error) {
    console.error("Error in getTeamProgressByCourse:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error occurred while retrieving team metrics",
      error: error.message
    });
  }
};

/**
 * @desc    Get progress details for the manager's team grouped by INDIVIDUAL EMPLOYEE
 * @route   GET /api/manager/insights/employees
 * @access  Private (Manager Only)
 */
exports.getTeamProgressByEmployee = async (req, res) => {
  try {
    const managerId = req.user?._id || req.query.mockManagerId;

    if (!managerId) {
      return res.status(400).json({ success: false, message: "Manager ID is required" });
    }

    const teamEmployeeMetrics = await User.aggregate([
      // Step 1: Filter learners for this manager
      {
        $match: {
          manager: new mongoose.Types.ObjectId(managerId),
          isActive: true
        }
      },
      // Step 2: Join with Progress entries
      {
        $lookup: {
          from: "progresses",
          localField: "_id",
          foreignField: "user",
          as: "learnings"
        }
      },
      // Step 3: Project dashboard summary statistics per team member
      {
        $project: {
          _id: 0,
          employeeId: "$_id",
          name: 1,
          email: 1,
          department: 1,
          enrolledCoursesCount: { $size: "$learnings" },
          completedCoursesCount: {
            $size: {
              $filter: {
                input: "$learnings",
                as: "item",
                cond: { $eq: ["$$item.isCompleted", true] }
              }
            }
          },
          averageProgress: {
            $round: [{ $avg: "$learnings.completionPercentage" }, 1]
          }
        }
      },
      // Step 4: Handle cases where learner has 0 courses enrolled
      {
        $addFields: {
          averageProgress: { $ifNull: ["$averageProgress", 0] }
        }
      },
      // Step 5: Sort by name alphabetically
      {
        $sort: { name: 1 }
      }
    ]);

    return res.status(200).json({
      success: true,
      count: teamEmployeeMetrics.length,
      data: teamEmployeeMetrics
    });
  } catch (error) {
    console.error("Error in getTeamProgressByEmployee:", error);
    return res.status(500).json({
      success: false,
      message: "Internal server error occurred while retrieving employee metrics",
      error: error.message
    });
  }
};
