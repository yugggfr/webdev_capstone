import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { useCourses } from '../context/CourseContext.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

const InstructorDashboard = () => {
  const {
    myCourses,
    fetchMyCourses,
    deleteCourse,
    submitCourse,
    loading,
    error
  } = useCourses();

  const [actionError, setActionError] = useState('');
  const [actionMessage, setActionMessage] = useState('');

  useEffect(() => {
    fetchMyCourses().catch(() => {});
  }, [fetchMyCourses]);

  const handleSubmitForApproval = async (courseId) => {
    setActionError('');
    setActionMessage('');
    try {
      await submitCourse(courseId);
      setActionMessage('Course submitted for admin review.');
    } catch (err) {
      setActionError(err.message);
    }
  };

  const handleDelete = async (courseId) => {
    setActionError('');
    setActionMessage('');
    try {
      await deleteCourse(courseId);
      setActionMessage('Course deleted.');
    } catch (err) {
      setActionError(err.message);
    }
  };

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <h1>Instructor Studio</h1>
          <p className="muted-text">
            Create courses, organize modules &amp; lessons, and manage quizzes.
          </p>
        </div>
        <div className="btn-group">
          <Link to="/instructor/analytics" className="btn btn-outline">
            View Analytics
          </Link>
          <Link to="/instructor/courses/new" className="btn btn-primary">
            + Create Course
          </Link>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {actionError && <div className="alert alert-error">{actionError}</div>}
      {actionMessage && <div className="alert alert-success">{actionMessage}</div>}

      {loading ? (
        <div className="loading-box">Loading your courses...</div>
      ) : myCourses.length === 0 ? (
        <div className="card empty-state">
          You have not created any courses yet.{' '}
          <Link to="/instructor/courses/new">Create your first course</Link>.
        </div>
      ) : (
        <div className="course-grid">
          {myCourses.map((course) => {
            const lessonCount = (course.modules || []).reduce(
              (sum, m) => sum + (m.lessons ? m.lessons.length : 0),
              0
            );
            return (
              <div key={course._id} className="card instructor-course-card">
                <div className="course-meta-row">
                  <span className="pill">{course.category}</span>
                  <span className="pill pill-muted">{course.level}</span>
                  <StatusBadge status={course.status} />
                </div>

                <h3>{course.title}</h3>
                <p className="muted-text">
                  {course.modules?.length || 0} modules &bull; {lessonCount} lessons
                </p>

                {course.status === 'blocked' && course.blockedReason && (
                  <div className="alert alert-error">
                    Blocked: {course.blockedReason}
                  </div>
                )}

                <div className="card-actions">
                  <Link
                    to={`/instructor/courses/${course._id}`}
                    className="btn btn-primary btn-sm"
                  >
                    Manage
                  </Link>
                  {course.status === 'draft' && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => handleSubmitForApproval(course._id)}
                    >
                      Submit for Approval
                    </button>
                  )}
                  <button
                    type="button"
                    className="btn btn-danger btn-sm"
                    onClick={() => handleDelete(course._id)}
                  >
                    Delete
                  </button>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
};

export default InstructorDashboard;
