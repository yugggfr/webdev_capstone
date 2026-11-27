import Course from '../models/Course.js';
import Lesson from '../models/Lesson.js';
import Enrollment from '../models/Enrollment.js';
import asyncHandler from '../utils/asyncHandler.js';
import calculateProgress from '../utils/calculateProgress.js';

const syncEnrollmentsAfterRemoval = async (courseId, removedLessonIds) => {
  const totalLessons = await Lesson.countDocuments({ course: courseId });
  const removedStrings = removedLessonIds.map((id) => id.toString());

  const enrollments = await Enrollment.find({ course: courseId });
  for (const enrollment of enrollments) {
    enrollment.completedLessons = enrollment.completedLessons.filter(
      (id) => !removedStrings.includes(id.toString())
    );
    enrollment.progressPercentage = calculateProgress(
      enrollment.completedLessons,
      totalLessons
    );
    enrollment.completedAt =
      totalLessons > 0 && enrollment.progressPercentage === 100
        ? enrollment.completedAt || new Date()
        : null;
    await enrollment.save();
  }
};

export const addModule = asyncHandler(async (req, res) => {
  const course = req.course;

  if (course.status === 'blocked') {
    const error = new Error('Blocked courses cannot be modified');
    error.statusCode = 400;
    throw error;
  }

  const { title, order } = req.body;
  if (!title || !title.trim()) {
    const error = new Error('Module title is required');
    error.statusCode = 400;
    throw error;
  }

  const nextOrder =
    order !== undefined ? Number(order) : course.modules.length + 1;

  course.modules.push({
    title: title.trim(),
    order: Number.isNaN(nextOrder) ? course.modules.length + 1 : nextOrder,
    lessons: []
  });

  await course.save();
  const updated = await Course.findById(course._id).populate('modules.lessons');
  res.status(201).json({ course: updated });
});

export const updateModule = asyncHandler(async (req, res) => {
  const course = req.course;

  if (course.status === 'blocked') {
    const error = new Error('Blocked courses cannot be modified');
    error.statusCode = 400;
    throw error;
  }

  const mod = course.modules.id(req.params.moduleId);
  if (!mod) {
    const error = new Error('Module not found');
    error.statusCode = 404;
    throw error;
  }

  const { title, order } = req.body;
  if (title !== undefined) {
    if (!title.trim()) {
      const error = new Error('Module title cannot be empty');
      error.statusCode = 400;
      throw error;
    }
    mod.title = title.trim();
  }

  if (order !== undefined && !Number.isNaN(Number(order))) {
    mod.order = Number(order);
  }

  await course.save();
  const updated = await Course.findById(course._id).populate('modules.lessons');
  res.json({ course: updated });
});

export const deleteModule = asyncHandler(async (req, res) => {
  const course = req.course;

  if (course.status === 'blocked') {
    const error = new Error('Blocked courses cannot be modified');
    error.statusCode = 400;
    throw error;
  }

  const mod = course.modules.id(req.params.moduleId);
  if (!mod) {
    const error = new Error('Module not found');
    error.statusCode = 404;
    throw error;
  }

  const lessonIds = [...mod.lessons];
  if (lessonIds.length > 0) {
    await Lesson.deleteMany({ _id: { $in: lessonIds } });
  }

  course.modules.pull(mod._id);
  await course.save();

  if (lessonIds.length > 0) {
    await syncEnrollmentsAfterRemoval(course._id, lessonIds);
  }

  const updated = await Course.findById(course._id).populate('modules.lessons');
  res.json({ course: updated });
});
