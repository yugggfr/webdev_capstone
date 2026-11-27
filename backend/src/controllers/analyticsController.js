import Course from '../models/Course.js';
import Enrollment from '../models/Enrollment.js';
import Attempt from '../models/Attempt.js';
import asyncHandler from '../utils/asyncHandler.js';

export const getEnrollmentsPerCourse = asyncHandler(async (req, res) => {
  const results = await Course.aggregate([
    { $match: { instructor: req.user._id } },
    {
      $lookup: {
        from: 'enrollments',
        localField: '_id',
        foreignField: 'course',
        as: 'enrollments'
      }
    },
    {
      $project: {
        _id: 1,
        title: 1,
        status: 1,
        category: 1,
        enrollmentCount: { $size: '$enrollments' },
        completedCount: {
          $size: {
            $filter: {
              input: '$enrollments',
              as: 'item',
              cond: { $eq: ['$$item.progressPercentage', 100] }
            }
          }
        }
      }
    },
    {
      $addFields: {
        completionRate: {
          $cond: [
            { $gt: ['$enrollmentCount', 0] },
            {
              $round: [
                {
                  $multiply: [
                    { $divide: ['$completedCount', '$enrollmentCount'] },
                    100
                  ]
                },
                1
              ]
            },
            0
          ]
        }
      }
    },
    { $sort: { enrollmentCount: -1, title: 1 } }
  ]);

  res.json({ courses: results });
});

export const getQuizScores = asyncHandler(async (req, res) => {
  const instructorCourses = await Course.find({
    instructor: req.user._id
  }).select('_id title');
  const courseIds = instructorCourses.map((c) => c._id);

  if (courseIds.length === 0) {
    return res.json({ quizScores: [], courseAverages: [] });
  }

  const quizScores = await Attempt.aggregate([
    { $match: { course: { $in: courseIds } } },
    {
      $group: {
        _id: { quiz: '$quiz', course: '$course' },
        averagePercentage: { $avg: '$percentage' },
        attemptCount: { $sum: 1 },
        passCount: {
          $sum: { $cond: ['$passed', 1, 0] }
        }
      }
    },
    {
      $lookup: {
        from: 'quizzes',
        localField: '_id.quiz',
        foreignField: '_id',
        as: 'quizDoc'
      }
    },
    { $unwind: '$quizDoc' },
    {
      $lookup: {
        from: 'courses',
        localField: '_id.course',
        foreignField: '_id',
        as: 'courseDoc'
      }
    },
    { $unwind: '$courseDoc' },
    {
      $project: {
        _id: 0,
        quizId: '$_id.quiz',
        quizTitle: '$quizDoc.title',
        courseId: '$_id.course',
        courseTitle: '$courseDoc.title',
        averagePercentage: { $round: ['$averagePercentage', 1] },
        attemptCount: 1,
        passRate: {
          $round: [
            { $multiply: [{ $divide: ['$passCount', '$attemptCount'] }, 100] },
            1
          ]
        }
      }
    },
    { $sort: { courseTitle: 1, quizTitle: 1 } }
  ]);

  const courseAverages = await Attempt.aggregate([
    { $match: { course: { $in: courseIds } } },
    {
      $group: {
        _id: '$course',
        averagePercentage: { $avg: '$percentage' },
        attemptCount: { $sum: 1 }
      }
    },
    {
      $lookup: {
        from: 'courses',
        localField: '_id',
        foreignField: '_id',
        as: 'courseDoc'
      }
    },
    { $unwind: '$courseDoc' },
    {
      $project: {
        _id: 0,
        courseId: '$_id',
        courseTitle: '$courseDoc.title',
        averagePercentage: { $round: ['$averagePercentage', 1] },
        attemptCount: 1
      }
    },
    { $sort: { averagePercentage: -1 } }
  ]);

  res.json({ quizScores, courseAverages });
});

export const getInstructorSummary = asyncHandler(async (req, res) => {
  const instructorCourses = await Course.find({
    instructor: req.user._id
  }).select('_id');
  const courseIds = instructorCourses.map((c) => c._id);

  if (courseIds.length === 0) {
    return res.json({
      totalCourses: 0,
      totalEnrollments: 0,
      totalUniqueStudents: 0,
      overallAverageQuizPercentage: 0
    });
  }

  const [enrollmentSummary, attemptSummary] = await Promise.all([
    Enrollment.aggregate([
      { $match: { course: { $in: courseIds } } },
      {
        $group: {
          _id: null,
          totalEnrollments: { $sum: 1 },
          uniqueStudents: { $addToSet: '$student' }
        }
      },
      {
        $project: {
          _id: 0,
          totalEnrollments: 1,
          totalUniqueStudents: { $size: '$uniqueStudents' }
        }
      }
    ]),
    Attempt.aggregate([
      { $match: { course: { $in: courseIds } } },
      {
        $group: {
          _id: null,
          averageQuizPercentage: { $avg: '$percentage' }
        }
      },
      {
        $project: {
          _id: 0,
          averageQuizPercentage: { $round: ['$averageQuizPercentage', 1] }
        }
      }
    ])
  ]);

  const eStats = enrollmentSummary[0] || {
    totalEnrollments: 0,
    totalUniqueStudents: 0
  };
  const aStats = attemptSummary[0] || { averageQuizPercentage: 0 };

  res.json({
    totalCourses: courseIds.length,
    totalEnrollments: eStats.totalEnrollments,
    totalUniqueStudents: eStats.totalUniqueStudents,
    overallAverageQuizPercentage: aStats.averageQuizPercentage || 0
  });
});

export const getCourseProgressDistribution = asyncHandler(async (req, res) => {
  const buckets = await Enrollment.aggregate([
    { $match: { course: req.course._id } },
    {
      $bucket: {
        groupBy: '$progressPercentage',
        boundaries: [0, 26, 51, 76, 100, 101],
        default: 'other',
        output: {
          count: { $sum: 1 }
        }
      }
    }
  ]);

  const bucketLabels = [
    { boundary: 0, label: '0-25%' },
    { boundary: 26, label: '26-50%' },
    { boundary: 51, label: '51-75%' },
    { boundary: 76, label: '76-99%' },
    { boundary: 100, label: '100%' }
  ];

  const countMap = new Map(buckets.map((b) => [b._id, b.count]));
  const distribution = bucketLabels.map((item) => ({
    range: item.label,
    count: countMap.get(item.boundary) || 0
  }));

  res.json({
    courseId: req.course._id,
    courseTitle: req.course.title,
    distribution
  });
});
