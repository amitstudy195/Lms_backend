const mongoose = require("mongoose");

const ModuleSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, "Module title is required"],
    trim: true,
  },
  description: {
    type: String,
    trim: true,
  },
  duration: {
    type: Number, // in minutes
    required: [true, "Module duration is required"],
    min: [1, "Duration must be at least 1 minute"],
  },
  order: {
    type: Number,
    required: [true, "Module order sequence is required"],
  },
  contentUrl: {
    type: String,
    trim: true,
  }
});

const QuizQuestionSchema = new mongoose.Schema({
  question: {
    type: String,
    required: [true, "Quiz question text is required"],
  },
  options: {
    type: [String],
    validate: {
      validator: function(val) {
        return val.length >= 2;
      },
      message: "A quiz question must have at least 2 options",
    }
  },
  correctOptionIndex: {
    type: Number,
    required: [true, "Correct option index is required"],
    min: 0,
  },
  points: {
    type: Number,
    default: 10,
  }
});

const CourseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, "Course title is required"],
      trim: true,
      index: true,
    },
    description: {
      type: String,
      required: [true, "Course description is required"],
    },
    category: {
      type: String,
      required: true,
      index: true,
    },
    level: {
      type: String,
      enum: ["beginner", "intermediate", "advanced"],
      default: "beginner",
    },
    modules: [ModuleSchema],
    quizzes: [QuizQuestionSchema],
    isActive: {
      type: Boolean,
      default: true,
    }
  },
  {
    timestamps: true,
  }
);

// Search optimization text index for search routing
CourseSchema.index({ title: "text", description: "text" });

module.exports = mongoose.model("Course", CourseSchema);
