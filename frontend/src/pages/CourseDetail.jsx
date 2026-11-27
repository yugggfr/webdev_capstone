import { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { useCourses } from '../context/CourseContext.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

const CourseDetail = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();
  const {
    currentCourse,
    isEnrolled,
    loading,
    error,
    fetchCourseById,
    enrollInCourse
  } = useCourses();

  const [enrolling, setEnrolling] = useState(false);
  const [actionError, setActionError] = useState('');

  useEffect(() => {
    fetchCourseById(id).catch(() => {});
  }, [id, fetchCourseById]);

  const handleEnroll = async () => {
    setActionError('');
    setEnrolling(true);
    try {
      await enrollInCourse(id);
      navigate(`/learn/${id}`);
    } catch (err) {
      setActionError(err.message);
    } finally {
      setEnrolling(false);
    }
  };

  if (loading && !currentCourse) {
    return <div className="container page">Loading course details...</div>;
  }

  if (error && !currentCourse) {
    return (
      <div className="container page">
        <div className="alert alert-error">{error}</div>
        <Link to="/courses" className="btn btn-outline">
          Back to Courses
        </Link>
      </div>
    );
  }

  if (!currentCourse) {
    return null;
  }

  const isOwner =
    user?.role === 'instructor' &&
    currentCourse.instructor?._id === user._id;

  const totalLessons = (currentCourse.modules || []).reduce(
    (sum, mod) => sum + (mod.lessons ? mod.lessons.length : 0),
    0
  );

  return (
    <div className="container page">
      <div className="card course-hero">
        <div className="course-hero-content">
          <div className="course-meta-row">
            <span className="pill">{currentCourse.category}</span>
            <span className="pill pill-muted">{currentCourse.level}</span>
            {user?.role !== 'student' && (
              <StatusBadge status={currentCourse.status} />
            )}
          </div>

          <h1>{currentCourse.title}</h1>
          <p className="course-hero-desc">{currentCourse.description}</p>
          <p className="muted-text">
            Instructor: <strong>{currentCourse.instructor?.name || 'Unknown'}</strong> |{' '}
            {currentCourse.modules?.length || 0} modules | {totalLessons} lessons
          </p>

          {currentCourse.status === 'blocked' && currentCourse.blockedReason && (
            <div className="alert alert-error">
              Blocked reason: {currentCourse.blockedReason}
            </div>
          )}

          {actionError && <div className="alert alert-error">{actionError}</div>}

          <div className="btn-group">
            {user?.role === 'student' && (
              isEnrolled ? (
                <Link to={`/learn/${currentCourse._id}`} className="btn btn-primary">
                  Continue Learning
                </Link>
              ) : (
                currentCourse.status === 'approved' && (
                  <button
                    type="button"
                    className="btn btn-primary"
                    onClick={handleEnroll}
                    disabled={enrolling}
                  >
                    {enrolling ? 'Enrolling...' : 'Enrol in Course'}
                  </button>
                )
              )
            )}

            {isOwner && (
              <Link
                to={`/instructor/courses/${currentCourse._id}`}
                className="btn btn-primary"
              >
                Manage Course
              </Link>
            )}

            <Link to="/courses" className="btn btn-outline">
              Back to Catalog
            </Link>
          </div>
        </div>

        {currentCourse.thumbnailUrl && (
          <div className="course-hero-media">
            <img src={currentCourse.thumbnailUrl} alt={currentCourse.title} />
          </div>
        )}
      </div>

      <div className="card section-block">
        <h2>Course Curriculum</h2>
        {!currentCourse.modules || currentCourse.modules.length === 0 ? (
          <p className="muted-text">No modules have been added to this course yet.</p>
        ) : (
          <div className="curriculum-list">
            {currentCourse.modules.map((mod, mIdx) => (
              <div key={mod._id} className="curriculum-module">
                <h3>
                  Module {mIdx + 1}: {mod.title}
                </h3>
                {!mod.lessons || mod.lessons.length === 0 ? (
                  <p className="muted-text">No lessons yet.</p>
                ) : (
                  <ul className="curriculum-lessons">
                    {mod.lessons.map((lesson, lIdx) => (
                      <li key={lesson._id} className="curriculum-lesson-item">
                        <span>
                          {lIdx + 1}. {lesson.title}
                        </span>
                        <span className="muted-text">
                          {lesson.contentType} • {lesson.durationMinutes || 0} min
                        </span>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            ))}
          </div>
        )}
      </div>
    </div>
  );
};

export default CourseDetail;
