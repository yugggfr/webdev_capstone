import mongoose from 'mongoose';

const moduleSchema = new mongoose.Schema({
  title: {
    type: String,
    required: [true, 'Module title is required'],
    trim: true
  },
  order: {
    type: Number,
    default: 0
  },
  lessons: [
    {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Lesson'
    }
  ]
});

const courseSchema = new mongoose.Schema(
  {
    title: {
      type: String,
      required: [true, 'Course title is required'],
      trim: true
    },
    description: {
      type: String,
      required: [true, 'Course description is required'],
      trim: true
    },
    category: {
      type: String,
      required: [true, 'Course category is required'],
      trim: true
    },
    level: {
      type: String,
      enum: ['beginner', 'intermediate', 'advanced'],
      default: 'beginner'
    },
    thumbnailUrl: {
      type: String,
      default: '',
      trim: true
    },
    instructor: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'User',
      required: true
    },
    status: {
      type: String,
      enum: ['draft', 'pending', 'approved', 'blocked'],
      default: 'draft'
    },
    blockedReason: {
      type: String,
      default: '',
      trim: true
    },
    modules: [moduleSchema]
  },
  {
    timestamps: true
  }
);

courseSchema.index({ title: 1 });
courseSchema.index({ category: 1 });
courseSchema.index({ status: 1 });
courseSchema.index({ instructor: 1 });

const Course = mongoose.model('Course', courseSchema);

export default Course;
