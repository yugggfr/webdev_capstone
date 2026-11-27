import mongoose from 'mongoose';

const questionSchema = new mongoose.Schema({
  text: {
    type: String,
    required: [true, 'Question text is required'],
    trim: true
  },
  options: {
    type: [String],
    required: true,
    validate: {
      validator: (arr) => Array.isArray(arr) && arr.length >= 2,
      message: 'Each question must have at least 2 options'
    }
  },
  correctOptionIndex: {
    type: Number,
    required: true
  },
  points: {
    type: Number,
    default: 1,
    min: 1
  }
});

const quizSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true
    },
    moduleId: {
      type: mongoose.Schema.Types.ObjectId,
      default: null
    },
    title: {
      type: String,
      required: [true, 'Quiz title is required'],
      trim: true
    },
    passPercentage: {
      type: Number,
      default: () => Number(process.env.DEFAULT_PASS_PERCENTAGE || 70),
      min: 0,
      max: 100
    },
    maxAttempts: {
      type: Number,
      default: 3,
      min: 0
    },
    questions: [questionSchema]
  },
  {
    timestamps: true
  }
);

const Quiz = mongoose.model('Quiz', quizSchema);

export default Quiz;
