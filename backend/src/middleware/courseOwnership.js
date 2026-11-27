import mongoose from 'mongoose';
import Course from '../models/Course.js';
import Lesson from '../models/Lesson.js';
import Quiz from '../models/Quiz.js';
import asyncHandler from '../utils/asyncHandler.js';

export const requireCourseOwnership = (
  resourceType = 'course',
  options = {}
) => {
  const { allowAdminDelete = false } = options;

  return asyncHandler(async (req, res, next) => {
    const resourceId = req.params.id || req.params.courseId;
    if (!mongoose.Types.ObjectId.isValid(resourceId)) {
      const error = new Error(`Invalid ${resourceType} ID`);
      error.statusCode = 400;
      throw error;
    }

    let course = null;

    if (resourceType === 'course') {
      course = await Course.findById(resourceId);
    } else if (resourceType === 'lesson') {
      const lesson = await Lesson.findById(resourceId);
      if (!lesson) {
        const error = new Error('Lesson not found');
        error.statusCode = 404;
        throw error;
      }
      req.lesson = lesson;
      course = await Course.findById(lesson.course);
    } else if (resourceType === 'quiz') {
      const quiz = await Quiz.findById(resourceId);
      if (!quiz) {
        const error = new Error('Quiz not found');
        error.statusCode = 404;
        throw error;
      }
      req.quiz = quiz;
      course = await Course.findById(quiz.course);
    }

    if (!course) {
      const error = new Error('Course not found');
      error.statusCode = 404;
      throw error;
    }

    req.course = course;

    if (req.user.role === 'admin') {
      if (req.method === 'GET' || (allowAdminDelete && req.method === 'DELETE')) {
        return next();
      }
      const error = new Error('Admins may only read or moderate courses');
      error.statusCode = 403;
      throw error;
    }

    if (
      req.user.role === 'instructor' &&
      course.instructor.toString() === req.user._id.toString()
    ) {
      return next();
    }

    const error = new Error('You do not own this course');
    error.statusCode = 403;
    throw error;
  });
};

const courseOwnership = requireCourseOwnership('course');

export default courseOwnership;
