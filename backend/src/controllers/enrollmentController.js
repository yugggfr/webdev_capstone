import Course from '../models/Course.js';
import Lesson from '../models/Lesson.js';
import Enrollment from '../models/Enrollment.js';
import asyncHandler from '../utils/asyncHandler.js';
import calculateProgress from '../utils/calculateProgress.js';

export const enrollInCourse = asyncHandler(async (req, res) => {
  const { courseId } = req.body;
  if (!courseId) {
    const error = new Error('courseId is required');
    error.statusCode = 400;
    throw error;
  }

  const course = await Course.findById(courseId);
  if (!course) {
    const error = new Error('Course not found');
    error.statusCode = 404;
    throw error;
  }

  if (course.status !== 'approved') {
    const error = new Error('Only approved courses are open for enrollment');
    error.statusCode = 400;
    throw error;
  }

  const existing = await Enrollment.findOne({
    student: req.user._id,
    course: course._id
  });

  if (existing) {
    const error = new Error('You are already enrolled in this course');
    error.statusCode = 409;
    throw error;
  }

  const enrollment = await Enrollment.create({
    student: req.user._id,
    course: course._id
  });

  res.status(201).json({ enrollment });
});

export const getMyEnrollments = asyncHandler(async (req, res) => {
  const enrollments = await Enrollment.find({ student: req.user._id })
    .populate({
      path: 'course',
      populate: [
        { path: 'instructor', select: 'name email' },
        { path: 'modules.lessons', select: 'title durationMinutes order' }
      ]
    })
    .sort({ enrolledAt: -1 });

  res.json({ enrollments });
});

export const completeLesson = asyncHandler(async (req, res) => {
  const { courseId, lessonId } = req.params;

  const lesson = await Lesson.findOne({ _id: lessonId, course: courseId });
  if (!lesson) {
    const error = new Error('Lesson not found in this course');
    error.statusCode = 404;
    throw error;
  }

  const enrollment = await Enrollment.findOneAndUpdate(
    { student: req.user._id, course: courseId },
    { $addToSet: { completedLessons: lesson._id } },
    { new: true }
  );

  if (!enrollment) {
    const error = new Error('You are not enrolled in this course');
    error.statusCode = 404;
    throw error;
  }

  const totalLessons = await Lesson.countDocuments({ course: courseId });
  enrollment.progressPercentage = calculateProgress(
    enrollment.completedLessons,
    totalLessons
  );

  if (totalLessons > 0 && enrollment.progressPercentage === 100) {
    enrollment.completedAt = enrollment.completedAt || new Date();
  } else {
    enrollment.completedAt = null;
  }

  await enrollment.save();
  res.json({ enrollment });
});

export const uncompleteLesson = asyncHandler(async (req, res) => {
  const { courseId, lessonId } = req.params;

  const enrollment = await Enrollment.findOneAndUpdate(
    { student: req.user._id, course: courseId },
    { $pull: { completedLessons: lessonId } },
    { new: true }
  );

  if (!enrollment) {
    const error = new Error('You are not enrolled in this course');
    error.statusCode = 404;
    throw error;
  }

  const totalLessons = await Lesson.countDocuments({ course: courseId });
  enrollment.progressPercentage = calculateProgress(
    enrollment.completedLessons,
    totalLessons
  );
  enrollment.completedAt =
    totalLessons > 0 && enrollment.progressPercentage === 100
      ? enrollment.completedAt || new Date()
      : null;

  await enrollment.save();
  res.json({ enrollment });
});

export const getCourseProgress = asyncHandler(async (req, res) => {
  const { courseId } = req.params;

  const enrollment = await Enrollment.findOne({
    student: req.user._id,
    course: courseId
  });

  if (!enrollment) {
    const error = new Error('You are not enrolled in this course');
    error.statusCode = 404;
    throw error;
  }

  const course = await Course.findById(courseId).populate('modules.lessons');
  if (!course) {
    const error = new Error('Course not found');
    error.statusCode = 404;
    throw error;
  }

  const completedSet = new Set(
    enrollment.completedLessons.map((id) => id.toString())
  );

  const sortedModules = [...course.modules].sort(
    (a, b) => (a.order ?? 0) - (b.order ?? 0)
  );

  let totalLessons = 0;
  let nextLesson = null;
  let firstLesson = null;

  const moduleProgress = sortedModules.map((mod) => {
    const sortedLessons = [...(mod.lessons || [])].sort(
      (a, b) => (a.order ?? 0) - (b.order ?? 0)
    );
    let modCompleted = 0;

    for (const lesson of sortedLessons) {
      totalLessons += 1;
      if (!firstLesson) {
        firstLesson = lesson;
      }
      if (completedSet.has(lesson._id.toString())) {
        modCompleted += 1;
      } else if (!nextLesson) {
        nextLesson = lesson;
      }
    }

    const modTotal = sortedLessons.length;
    return {
      moduleId: mod._id,
      title: mod.title,
      order: mod.order,
      totalLessons: modTotal,
      completedLessons: modCompleted,
      progressPercentage: calculateProgress(
        sortedLessons
          .filter((l) => completedSet.has(l._id.toString()))
          .map((l) => l._id),
        modTotal
      )
    };
  });

  res.json({
    enrollment,
    totalLessons,
    completedCount: completedSet.size,
    progressPercentage: enrollment.progressPercentage,
    completedAt: enrollment.completedAt,
    completedLessons: enrollment.completedLessons,
    moduleProgress,
    nextLesson: nextLesson || firstLesson
  });
});
