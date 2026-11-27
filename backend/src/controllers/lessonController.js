import Course from '../models/Course.js';
import Lesson from '../models/Lesson.js';
import Enrollment from '../models/Enrollment.js';
import asyncHandler from '../utils/asyncHandler.js';
import calculateProgress from '../utils/calculateProgress.js';

export const createLesson = asyncHandler(async (req, res) => {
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

  const { title, contentType = 'text', content, durationMinutes = 0, order } = req.body;

  if (!title || !title.trim() || !content || !content.trim()) {
    const error = new Error('Lesson title and content are required');
    error.statusCode = 400;
    throw error;
  }

  if (!['text', 'video', 'link'].includes(contentType)) {
    const error = new Error('Invalid lesson contentType');
    error.statusCode = 400;
    throw error;
  }

  const nextOrder = order !== undefined ? Number(order) : mod.lessons.length + 1;

  const lesson = await Lesson.create({
    course: course._id,
    moduleId: mod._id,
    title: title.trim(),
    contentType,
    content: content.trim(),
    durationMinutes: Number(durationMinutes) || 0,
    order: Number.isNaN(nextOrder) ? mod.lessons.length + 1 : nextOrder
  });

  mod.lessons.push(lesson._id);
  await course.save();

  const totalLessons = await Lesson.countDocuments({ course: course._id });
  const enrollments = await Enrollment.find({ course: course._id });
  for (const enrollment of enrollments) {
    enrollment.progressPercentage = calculateProgress(
      enrollment.completedLessons,
      totalLessons
    );
    if (enrollment.progressPercentage < 100) {
      enrollment.completedAt = null;
    }
    await enrollment.save();
  }

  res.status(201).json({ lesson });
});

export const getLessonById = asyncHandler(async (req, res) => {
  const lesson = await Lesson.findById(req.params.id);
  if (!lesson) {
    const error = new Error('Lesson not found');
    error.statusCode = 404;
    throw error;
  }

  const course = await Course.findById(lesson.course);
  if (!course) {
    const error = new Error('Course not found');
    error.statusCode = 404;
    throw error;
  }

  const isAdmin = req.user.role === 'admin';
  const isOwner =
    req.user.role === 'instructor' &&
    course.instructor.toString() === req.user._id.toString();

  let isEnrolled = false;
  if (req.user.role === 'student') {
    const enrollment = await Enrollment.findOne({
      student: req.user._id,
      course: course._id
    });
    isEnrolled = Boolean(enrollment);
  }

  if (!isAdmin && !isOwner && !isEnrolled) {
    const error = new Error('You must be enrolled in this course to view this lesson');
    error.statusCode = 403;
    throw error;
  }

  res.json({ lesson });
});

export const updateLesson = asyncHandler(async (req, res) => {
  const course = req.course;
  const lesson = req.lesson;

  if (course.status === 'blocked') {
    const error = new Error('Blocked courses cannot be modified');
    error.statusCode = 400;
    throw error;
  }

  const { title, contentType, content, durationMinutes, order } = req.body;

  if (contentType && !['text', 'video', 'link'].includes(contentType)) {
    const error = new Error('Invalid lesson contentType');
    error.statusCode = 400;
    throw error;
  }

  if (title !== undefined) lesson.title = title.trim();
  if (contentType !== undefined) lesson.contentType = contentType;
  if (content !== undefined) lesson.content = content.trim();
  if (durationMinutes !== undefined) lesson.durationMinutes = Number(durationMinutes) || 0;
  if (order !== undefined && !Number.isNaN(Number(order))) {
    lesson.order = Number(order);
  }

  await lesson.save();
  res.json({ lesson });
});

export const deleteLesson = asyncHandler(async (req, res) => {
  const course = req.course;
  const lesson = req.lesson;

  if (course.status === 'blocked') {
    const error = new Error('Blocked courses cannot be modified');
    error.statusCode = 400;
    throw error;
  }

  const mod = course.modules.id(lesson.moduleId);
  if (mod) {
    mod.lessons.pull(lesson._id);
    await course.save();
  }

  await Lesson.deleteOne({ _id: lesson._id });

  const totalLessons = await Lesson.countDocuments({ course: course._id });
  const enrollments = await Enrollment.find({ course: course._id });

  for (const enrollment of enrollments) {
    enrollment.completedLessons.pull(lesson._id);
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

  res.json({ message: 'Lesson deleted' });
});
