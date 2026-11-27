import mongoose from 'mongoose';

const lessonSchema = new mongoose.Schema(
  {
    course: {
      type: mongoose.Schema.Types.ObjectId,
      ref: 'Course',
      required: true
    },
    moduleId: {
      type: mongoose.Schema.Types.ObjectId,
      required: true
    },
    title: {
      type: String,
      required: [true, 'Lesson title is required'],
      trim: true
    },
    contentType: {
      type: String,
      enum: ['text', 'video', 'link'],
      default: 'text'
    },
    content: {
      type: String,
      required: [true, 'Lesson content is required'],
      trim: true
    },
    durationMinutes: {
      type: Number,
      default: 0,
      min: 0
    },
    order: {
      type: Number,
      default: 0
    }
  },
  {
    timestamps: true
  }
);

const Lesson = mongoose.model('Lesson', lessonSchema);

export default Lesson;
