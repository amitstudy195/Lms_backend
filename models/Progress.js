const mongoose = require("mongoose");

const QuizAttemptSchema = new mongoose.Schema({
  score: {
    type: Number,
    required: true,
  },
  totalPoints: {
    type: Number,
    required: true,
  },
  passed: {
    type: Boolean,
    required: true,
  },
  attemptedAt: {
    type: Date,
    default: Date.now,
  }
});

const ProgressSchema = new mongoose.Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
      index: true,
    },
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Course",
      required: true,
      index: true,
    },
    // Array of Module IDs (from Course.modules) that the user has finished
    completedModules: [
      {
        type: mongoose.Schema.Types.ObjectId,
      }
    ],
    completionPercentage: {
      type: Number,
      default: 0,
      min: 0,
      max: 100,
      index: true, // Indexing for quick manager analytics filtering
    },
    isCompleted: {
      type: Boolean,
      default: false,
      index: true,
    },
    quizAttempts: [QuizAttemptSchema],
    lastAccessedAt: {
      type: Date,
      default: Date.now,
    }
  },
  {
    timestamps: true,
  }
);

// CRITICAL: Compound index ensuring a user has exactly one enrollment/progress document per course.
ProgressSchema.index({ user: 1, course: 1 }, { unique: true });

// Middleware hook to automatically set isCompleted flag if progress hits 100
ProgressSchema.pre("save", function(next) {
  if (this.completionPercentage >= 100) {
    this.isCompleted = true;
    this.completionPercentage = 100;
  } else {
    this.isCompleted = false;
  }
  next();
});

module.exports = mongoose.model("Progress", ProgressSchema);
