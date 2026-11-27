import User from '../models/User.js';
import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import Attempt from '../models/Attempt.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getAdminCourses = asyncHandler(async (req, res) => {
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));
  const { status = 'pending', search } = req.query;

  const filter = {};
  if (status && status !== 'all') {
    filter.status = status;
  }

  if (search && search.trim()) {
    const regex = new RegExp(search.trim(), 'i');
    filter.$or = [{ title: regex }, { category: regex }];
  }

  const total = await Course.countDocuments(filter);
  const totalPages = Math.max(1, Math.ceil(total / limit));

  const courses = await Course.find(filter)
    .populate('instructor', 'name email')
    .sort({ updatedAt: -1 })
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

export const approveCourse = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) {
    const error = new Error('Course not found');
    error.statusCode = 404;
    throw error;
  }

  course.status = 'approved';
  course.blockedReason = '';
  await course.save();

  const populated = await Course.findById(course._id).populate(
    'instructor',
    'name email'
  );
  res.json({ course: populated });
});

export const blockCourse = asyncHandler(async (req, res) => {
  const { reason } = req.body;
  if (!reason || !reason.trim()) {
    const error = new Error('A block reason is required');
    error.statusCode = 400;
    throw error;
  }

  const course = await Course.findById(req.params.id);
  if (!course) {
    const error = new Error('Course not found');
    error.statusCode = 404;
    throw error;
  }

  course.status = 'blocked';
  course.blockedReason = reason.trim();
  await course.save();

  const populated = await Course.findById(course._id).populate(
    'instructor',
    'name email'
  );
  res.json({ course: populated });
});

export const getPlatformSummary = asyncHandler(async (req, res) => {
  const [usersAgg, coursesAgg, totalEnrollments, totalAttempts] =
    await Promise.all([
      User.aggregate([
        { $group: { _id: '$role', count: { $sum: 1 } } }
      ]),
      Course.aggregate([
        { $group: { _id: '$status', count: { $sum: 1 } } }
      ]),
      Enrollment.countDocuments(),
      Attempt.countDocuments()
    ]);

  const usersByRole = { admin: 0, instructor: 0, student: 0 };
  for (const row of usersAgg) {
    usersByRole[row._id] = row.count;
  }

  const coursesByStatus = { draft: 0, pending: 0, approved: 0, blocked: 0 };
  for (const row of coursesAgg) {
    coursesByStatus[row._id] = row.count;
  }

  res.json({
    usersByRole,
    coursesByStatus,
    totalUsers:
      usersByRole.admin + usersByRole.instructor + usersByRole.student,
    totalCourses:
      coursesByStatus.draft +
      coursesByStatus.pending +
      coursesByStatus.approved +
      coursesByStatus.blocked,
    totalEnrollments,
    totalAttempts
  });
});
