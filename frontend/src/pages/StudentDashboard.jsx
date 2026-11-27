import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import http from '../api/http.js';
import { useCourses } from '../context/CourseContext.jsx';
import ProgressBar from '../components/ProgressBar.jsx';
import DataTable from '../components/DataTable.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

const StudentDashboard = () => {
  const { enrollments, fetchMyEnrollments, loading, error } = useCourses();
  const [attempts, setAttempts] = useState([]);
  const [attemptsError, setAttemptsError] = useState('');

  useEffect(() => {
    fetchMyEnrollments().catch(() => {});
    http
      .get('/attempts/mine')
      .then((res) => setAttempts(res.attempts || []))
      .catch((err) => setAttemptsError(err.message));
  }, [fetchMyEnrollments]);

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <h1>My Learning Dashboard</h1>
          <p className="muted-text">
            Track your enrolled courses, lesson progress, and quiz results.
          </p>
        </div>
        <Link to="/courses" className="btn btn-primary">
          Browse Courses
        </Link>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <section className="section-block">
        <h2>Enrolled Courses</h2>
        {loading ? (
          <div className="loading-box">Loading enrollments...</div>
        ) : enrollments.length === 0 ? (
          <div className="card empty-state">
            You are not enrolled in any courses yet.{' '}
            <Link to="/courses">Browse courses</Link> to get started.
          </div>
        ) : (
          <div className="course-grid">
            {enrollments.map((item) => {
              const course = item.course;
              if (!course) return null;
              return (
                <div key={item._id} className="card enrollment-card">
                  <div className="course-meta-row">
                    <span className="pill">{course.category}</span>
                    <span className="pill pill-muted">{course.level}</span>
                    {course.status === 'blocked' && <StatusBadge status="blocked" />}
                  </div>
                  <h3>{course.title}</h3>
                  <p className="muted-text">
                    Instructor: {course.instructor?.name || 'Instructor'}
                  </p>
                  <ProgressBar
                    percentage={item.progressPercentage}
                    label={
                      item.completedAt
                        ? 'Completed'
                        : 'Course Progress'
                    }
                  />
                  <div className="card-actions">
                    <Link
                      to={`/learn/${course._id}`}
                      className="btn btn-primary btn-sm"
                    >
                      {item.progressPercentage > 0 ? 'Resume' : 'Start Learning'}
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="card section-block">
        <h2>Recent Quiz Attempts</h2>
        {attemptsError && <div className="alert alert-error">{attemptsError}</div>}
        <DataTable
          rows={attempts}
          emptyMessage="No quiz attempts recorded yet."
          columns={[
            {
              key: 'course',
              label: 'Course',
              render: (row) => row.course?.title || 'Course'
            },
            {
              key: 'quiz',
              label: 'Quiz',
              render: (row) => row.quiz?.title || 'Quiz'
            },
            { key: 'attemptNumber', label: 'Attempt #' },
            {
              key: 'score',
              label: 'Score',
              render: (row) => `${row.score} / ${row.totalPoints}`
            },
            {
              key: 'percentage',
              label: 'Percentage',
              render: (row) => `${row.percentage}%`
            },
            {
              key: 'passed',
              label: 'Status',
              render: (row) => (
                <span
                  className={`status-badge ${
                    row.passed ? 'status-approved' : 'status-blocked'
                  }`}
                >
                  {row.passed ? 'Passed' : 'Failed'}
                </span>
              )
            },
            {
              key: 'submittedAt',
              label: 'Date',
              render: (row) => new Date(row.submittedAt).toLocaleDateString()
            }
          ]}
        />
      </section>
    </div>
  );
};

export default StudentDashboard;
