import Course from '../models/Course.js';
import Lesson from '../models/Lesson.js';
import Enrollment from '../models/Enrollment.js';
import Quiz from '../models/Quiz.js';
import Attempt from '../models/Attempt.js';
import asyncHandler from '../utils/asyncHandler.js';

const sortCourseStructure = (courseObj) => {
  if (!courseObj || !Array.isArray(courseObj.modules)) {
    return courseObj;
  }
  courseObj.modules.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
  for (const mod of courseObj.modules) {
    if (Array.isArray(mod.lessons)) {
      mod.lessons.sort((a, b) => (a.order ?? 0) - (b.order ?? 0));
    }
  }
  return courseObj;
};

export const getCourses = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 9));
  const { search, category, level, status } = req.query;

  const conditions = [];

  if (req.user.role === 'student') {
    conditions.push({ status: 'approved' });
  } else if (req.user.role === 'instructor') {
    conditions.push({
      $or: [{ status: 'approved' }, { instructor: req.user._id }]
    });
  } else if (req.user.role === 'admin' && status && status !== 'all') {
    conditions.push({ status });
  }

  if (category && category.trim()) {
    conditions.push({ category: new RegExp(`^${category.trim()}$`, 'i') });
  }

  if (level && ['beginner', 'intermediate', 'advanced'].includes(level)) {
    conditions.push({ level });
  }

  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    conditions.push({
      $or: [{ title: regex }, { description: regex }, { category: regex }]
    });
  }

  const filter = conditions.length > 0 ? { $and: conditions } : {};

  const total = await Course.countDocuments(filter);
  const totalPages = Math.max(1, Math.ceil(total / limit));

  const courses = await Course.find(filter)
    .populate('instructor', 'name email')
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);

  res.json({
    courses,
    page,
    limit,
    total,
    totalPages
  });
});

export const getMyCourses = asyncHandler(async (req, res) => {
  const courses = await Course.find({ instructor: req.user._id })
    .populate('instructor', 'name email')
    .sort({ createdAt: -1 });

  res.json({ courses });
});

export const getCourseById = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id)
    .populate('instructor', 'name email')
    .populate('modules.lessons');

  if (!course) {
    const error = new Error('Course not found');
    error.statusCode = 404;
    throw error;
  }

  const isOwner =
    req.user.role === 'instructor' &&
    course.instructor._id.toString() === req.user._id.toString();
  const isAdmin = req.user.role === 'admin';

  let isEnrolled = false;
  if (req.user.role === 'student') {
    const enrollment = await Enrollment.findOne({
      student: req.user._id,
      course: course._id
    });
    isEnrolled = Boolean(enrollment);
  }

  if (!isAdmin && !isOwner && !isEnrolled && course.status !== 'approved') {
    const error = new Error('You do not have access to this course');
    error.statusCode = 403;
    throw error;
  }

  const courseObj = sortCourseStructure(course.toObject());

  if (req.user.role === 'student' && !isEnrolled) {
    courseObj.modules = courseObj.modules.map((mod) => ({
      ...mod,
      lessons: (mod.lessons || []).map((lesson) => ({
        _id: lesson._id,
        course: lesson.course,
        moduleId: lesson.moduleId,
        title: lesson.title,
        contentType: lesson.contentType,
        durationMinutes: lesson.durationMinutes,
        order: lesson.order
      }))
    }));
  }

  res.json({ course: courseObj, isEnrolled });
});

export const createCourse = asyncHandler(async (req, res) => {
  const { title, description, category, level, thumbnailUrl } = req.body;

  if (!title || !description || !category) {
    const error = new Error('Title, description, and category are required');
    error.statusCode = 400;
    throw error;
  }

  if (level && !['beginner', 'intermediate', 'advanced'].includes(level)) {
    const error = new Error('Invalid course level');
    error.statusCode = 400;
    throw error;
  }

  const course = await Course.create({
    title: title.trim(),
    description: description.trim(),
    category: category.trim(),
    level: level || 'beginner',
    thumbnailUrl: thumbnailUrl ? thumbnailUrl.trim() : '',
    instructor: req.user._id,
    status: 'draft'
  });

  res.status(201).json({ course });
});

export const updateCourse = asyncHandler(async (req, res) => {
  const course = req.course;

  if (course.status === 'blocked') {
    const error = new Error('Blocked courses cannot be edited');
    error.statusCode = 400;
    throw error;
  }

  const { title, description, category, level, thumbnailUrl } = req.body;

  if (level && !['beginner', 'intermediate', 'advanced'].includes(level)) {
    const error = new Error('Invalid course level');
    error.statusCode = 400;
    throw error;
  }

  if (title !== undefined) course.title = title.trim();
  if (description !== undefined) course.description = description.trim();
  if (category !== undefined) course.category = category.trim();
  if (level !== undefined) course.level = level;
  if (thumbnailUrl !== undefined) course.thumbnailUrl = thumbnailUrl.trim();

  await course.save();
  res.json({ course });
});

export const deleteCourse = asyncHandler(async (req, res) => {
  const course = req.course;

  const hasEnrollments = await Enrollment.exists({ course: course._id });
  if (hasEnrollments) {
    const error = new Error(
      'Cannot delete a course that has active student enrollments'
    );
    error.statusCode = 400;
    throw error;
  }

  await Promise.all([
    Lesson.deleteMany({ course: course._id }),
    Quiz.deleteMany({ course: course._id }),
    Attempt.deleteMany({ course: course._id }),
    Course.deleteOne({ _id: course._id })
  ]);

  res.json({ message: 'Course and associated resources deleted' });
});

export const submitCourse = asyncHandler(async (req, res) => {
  const course = req.course;

  if (course.status !== 'draft') {
    const error = new Error('Only draft courses can be submitted for approval');
    error.statusCode = 400;
    throw error;
  }

  const hasValidModule = course.modules.some(
    (mod) => Array.isArray(mod.lessons) && mod.lessons.length > 0
  );

  if (!hasValidModule) {
    const error = new Error(
      'Course must have at least one module with at least one lesson before submission'
    );
    error.statusCode = 400;
    throw error;
  }

  course.status = 'pending';
  await course.save();

  res.json({ course });
});
