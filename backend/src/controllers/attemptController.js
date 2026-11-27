import Quiz from '../models/Quiz.js';
import Attempt from '../models/Attempt.js';
import Enrollment from '../models/Enrollment.js';
import asyncHandler from '../utils/asyncHandler.js';
import gradeQuiz from '../utils/gradeQuiz.js';

export const submitAttempt = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) {
    const error = new Error('Quiz not found');
    error.statusCode = 404;
    throw error;
  }

  const enrolled = await Enrollment.exists({
    student: req.user._id,
    course: quiz.course
  });

  if (!enrolled) {
    const error = new Error('You must be enrolled in the course to attempt this quiz');
    error.statusCode = 403;
    throw error;
  }

  const existingAttempts = await Attempt.countDocuments({
    student: req.user._id,
    quiz: quiz._id
  });

  if (quiz.maxAttempts > 0 && existingAttempts >= quiz.maxAttempts) {
    const error = new Error('Maximum quiz attempts reached');
    error.statusCode = 400;
    throw error;
  }

  const { answers } = req.body;
  if (!Array.isArray(answers)) {
    const error = new Error('Answers array is required');
    error.statusCode = 400;
    throw error;
  }

  const graded = gradeQuiz(quiz, answers);

  const attempt = await Attempt.create({
    quiz: quiz._id,
    course: quiz.course,
    student: req.user._id,
    answers: graded.answers,
    score: graded.score,
    totalPoints: graded.totalPoints,
    percentage: graded.percentage,
    passed: graded.passed,
    attemptNumber: existingAttempts + 1
  });

  res.status(201).json({
    attempt,
    score: graded.score,
    totalPoints: graded.totalPoints,
    percentage: graded.percentage,
    passed: graded.passed,
    breakdown: graded.breakdown
  });
});

export const getMyQuizAttempts = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) {
    const error = new Error('Quiz not found');
    error.statusCode = 404;
    throw error;
  }

  const attempts = await Attempt.find({
    student: req.user._id,
    quiz: quiz._id
  }).sort({ submittedAt: -1 });

  res.json({ attempts });
});

export const getMyAttempts = asyncHandler(async (req, res) => {
  const attempts = await Attempt.find({ student: req.user._id })
    .populate('quiz', 'title passPercentage maxAttempts')
    .populate('course', 'title')
    .sort({ submittedAt: -1 });

  res.json({ attempts });
});

export const getQuizAttempts = asyncHandler(async (req, res) => {
  const quiz = req.quiz;
  const page = Math.max(1, Number(req.query.page) || 1);
  const limit = Math.min(50, Math.max(1, Number(req.query.limit) || 10));

  const filter = { quiz: quiz._id };
  const total = await Attempt.countDocuments(filter);
  const totalPages = Math.max(1, Math.ceil(total / limit));

  const attempts = await Attempt.find(filter)
    .populate('student', 'name email')
    .sort({ submittedAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);

  res.json({
    attempts,
    page,
    limit,
    total,
    totalPages
  });
});
