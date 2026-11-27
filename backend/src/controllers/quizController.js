import Course from '../models/Course.js';
import Quiz from '../models/Quiz.js';
import Attempt from '../models/Attempt.js';
import Enrollment from '../models/Enrollment.js';
import asyncHandler from '../utils/asyncHandler.js';

const validateQuestions = (questions) => {
  if (!Array.isArray(questions) || questions.length === 0) {
    return 'Quiz must include at least one question';
  }

  for (let i = 0; i < questions.length; i += 1) {
    const q = questions[i];
    if (!q || !q.text || !q.text.trim()) {
      return `Question ${i + 1} must have text`;
    }
    if (!Array.isArray(q.options) || q.options.length < 2) {
      return `Question ${i + 1} must have at least 2 options`;
    }
    if (q.options.some((opt) => typeof opt !== 'string' || !opt.trim())) {
      return `Question ${i + 1} options cannot be empty`;
    }
    const idx = Number(q.correctOptionIndex);
    if (!Number.isInteger(idx) || idx < 0 || idx >= q.options.length) {
      return `Question ${i + 1} must have a valid correctOptionIndex`;
    }
  }

  return null;
};

const stripCorrectAnswers = (quizDoc) => {
  const quiz = quizDoc.toObject ? quizDoc.toObject() : { ...quizDoc };
  quiz.questions = (quiz.questions || []).map((q) => ({
    _id: q._id,
    text: q.text,
    options: q.options,
    points: q.points
  }));
  return quiz;
};

export const createQuiz = asyncHandler(async (req, res) => {
  const course = req.course;

  if (course.status === 'blocked') {
    const error = new Error('Blocked courses cannot be modified');
    error.statusCode = 400;
    throw error;
  }

  const { title, moduleId = null, passPercentage, maxAttempts, questions } = req.body;

  if (!title || !title.trim()) {
    const error = new Error('Quiz title is required');
    error.statusCode = 400;
    throw error;
  }

  const validationError = validateQuestions(questions);
  if (validationError) {
    const error = new Error(validationError);
    error.statusCode = 400;
    throw error;
  }

  const normalizedQuestions = questions.map((q) => ({
    text: q.text.trim(),
    options: q.options.map((opt) => opt.trim()),
    correctOptionIndex: Number(q.correctOptionIndex),
    points: q.points !== undefined ? Math.max(1, Number(q.points) || 1) : 1
  }));

  const quiz = await Quiz.create({
    course: course._id,
    moduleId: moduleId || null,
    title: title.trim(),
    passPercentage:
      passPercentage !== undefined
        ? Number(passPercentage)
        : Number(process.env.DEFAULT_PASS_PERCENTAGE || 70),
    maxAttempts: maxAttempts !== undefined ? Number(maxAttempts) : 3,
    questions: normalizedQuestions
  });

  res.status(201).json({ quiz });
});

export const updateQuiz = asyncHandler(async (req, res) => {
  const course = req.course;
  const quiz = req.quiz;

  if (course.status === 'blocked') {
    const error = new Error('Blocked courses cannot be modified');
    error.statusCode = 400;
    throw error;
  }

  const { title, moduleId, passPercentage, maxAttempts, questions } = req.body;

  if (title !== undefined) {
    if (!title.trim()) {
      const error = new Error('Quiz title cannot be empty');
      error.statusCode = 400;
      throw error;
    }
    quiz.title = title.trim();
  }

  if (moduleId !== undefined) quiz.moduleId = moduleId || null;
  if (passPercentage !== undefined) quiz.passPercentage = Number(passPercentage);
  if (maxAttempts !== undefined) quiz.maxAttempts = Number(maxAttempts);

  if (questions !== undefined) {
    const validationError = validateQuestions(questions);
    if (validationError) {
      const error = new Error(validationError);
      error.statusCode = 400;
      throw error;
    }
    quiz.questions = questions.map((q) => ({
      text: q.text.trim(),
      options: q.options.map((opt) => opt.trim()),
      correctOptionIndex: Number(q.correctOptionIndex),
      points: q.points !== undefined ? Math.max(1, Number(q.points) || 1) : 1
    }));
  }

  await quiz.save();
  res.json({ quiz });
});

export const deleteQuiz = asyncHandler(async (req, res) => {
  const course = req.course;
  const quiz = req.quiz;

  if (course.status === 'blocked') {
    const error = new Error('Blocked courses cannot be modified');
    error.statusCode = 400;
    throw error;
  }

  await Promise.all([
    Attempt.deleteMany({ quiz: quiz._id }),
    Quiz.deleteOne({ _id: quiz._id })
  ]);

  res.json({ message: 'Quiz deleted' });
});

export const getCourseQuizzes = asyncHandler(async (req, res) => {
  const course = await Course.findById(req.params.id);
  if (!course) {
    const error = new Error('Course not found');
    error.statusCode = 404;
    throw error;
  }

  const isAdmin = req.user.role === 'admin';
  const isOwner =
    req.user.role === 'instructor' &&
    course.instructor.toString() === req.user._id.toString();

  if (!isAdmin && !isOwner) {
    if (req.user.role !== 'student') {
      const error = new Error('Forbidden');
      error.statusCode = 403;
      throw error;
    }
    const enrolled = await Enrollment.exists({
      student: req.user._id,
      course: course._id
    });
    if (!enrolled) {
      const error = new Error('You must be enrolled to access course quizzes');
      error.statusCode = 403;
      throw error;
    }
  }

  const quizzes = await Quiz.find({ course: course._id }).sort({ createdAt: 1 });
  const result =
    req.user.role === 'student' ? quizzes.map(stripCorrectAnswers) : quizzes;

  res.json({ quizzes: result });
});

export const getQuizById = asyncHandler(async (req, res) => {
  const quiz = await Quiz.findById(req.params.id);
  if (!quiz) {
    const error = new Error('Quiz not found');
    error.statusCode = 404;
    throw error;
  }

  const course = await Course.findById(quiz.course);
  if (!course) {
    const error = new Error('Course not found');
    error.statusCode = 404;
    throw error;
  }

  const isAdmin = req.user.role === 'admin';
  const isOwner =
    req.user.role === 'instructor' &&
    course.instructor.toString() === req.user._id.toString();

  if (!isAdmin && !isOwner) {
    if (req.user.role !== 'student') {
      const error = new Error('Forbidden');
      error.statusCode = 403;
      throw error;
    }
    const enrolled = await Enrollment.exists({
      student: req.user._id,
      course: course._id
    });
    if (!enrolled) {
      const error = new Error('You must be enrolled to view this quiz');
      error.statusCode = 403;
      throw error;
    }
  }

  const payload =
    req.user.role === 'student' ? stripCorrectAnswers(quiz) : quiz;

  res.json({ quiz: payload });
});
