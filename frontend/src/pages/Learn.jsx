import { useEffect, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import http from '../api/http.js';
import ProgressBar from '../components/ProgressBar.jsx';

const Learn = () => {
  const { courseId } = useParams();

  const [course, setCourse] = useState(null);
  const [progress, setProgress] = useState(null);
  const [quizzes, setQuizzes] = useState([]);
  const [activeLesson, setActiveLesson] = useState(null);
  const [loading, setLoading] = useState(true);
  const [toggling, setToggling] = useState(false);
  const [error, setError] = useState('');

  const loadData = useCallback(async (preserveLessonId = null) => {
    setError('');
    try {
      const [courseRes, progressRes, quizzesRes] = await Promise.all([
        http.get(`/courses/${courseId}`),
        http.get(`/enrollments/${courseId}/progress`),
        http.get(`/courses/${courseId}/quizzes`)
      ]);

      setCourse(courseRes.course);
      setProgress(progressRes);
      setQuizzes(quizzesRes.quizzes || []);

      const allLessons = (courseRes.course.modules || []).flatMap(
        (m) => m.lessons || []
      );

      if (preserveLessonId) {
        const found = allLessons.find((l) => l._id === preserveLessonId);
        if (found) {
          setActiveLesson(found);
          return;
        }
      }

      if (progressRes.nextLesson) {
        const matched = allLessons.find((l) => l._id === progressRes.nextLesson._id);
        setActiveLesson(matched || allLessons[0] || null);
      } else {
        setActiveLesson(allLessons[0] || null);
      }
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [courseId]);

  useEffect(() => {
    setLoading(true);
    loadData();
  }, [loadData]);

  const completedSet = new Set(
    (progress?.completedLessons || []).map((id) => id.toString())
  );

  const orderedLessons = (course?.modules || []).flatMap(
    (mod) => mod.lessons || []
  );

  const activeIndex = activeLesson
    ? orderedLessons.findIndex((l) => l._id === activeLesson._id)
    : -1;

  const isCompleted = activeLesson
    ? completedSet.has(activeLesson._id.toString())
    : false;

  const handleToggleComplete = async () => {
    if (!activeLesson) return;
    setToggling(true);
    setError('');
    try {
      if (isCompleted) {
        await http.delete(
          `/enrollments/${courseId}/lessons/${activeLesson._id}/complete`
        );
      } else {
        await http.post(
          `/enrollments/${courseId}/lessons/${activeLesson._id}/complete`
        );
      }
      await loadData(activeLesson._id);
    } catch (err) {
      setError(err.message);
    } finally {
      setToggling(false);
    }
  };

  if (loading) {
    return <div className="container page">Loading course player...</div>;
  }

  if (error && !course) {
    return (
      <div className="container page">
        <div className="alert alert-error">{error}</div>
        <Link to="/student" className="btn btn-outline">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  if (!course) return null;

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <Link to="/student" className="back-link">
            &larr; Back to My Learning
          </Link>
          <h1>{course.title}</h1>
        </div>
        <div className="learn-progress-box">
          <ProgressBar
            percentage={progress?.progressPercentage || 0}
            label={`${progress?.completedCount || 0} of ${progress?.totalLessons || 0} lessons completed`}
          />
        </div>
      </div>

      {course.status === 'blocked' && (
        <div className="alert alert-warning">
          This course is currently blocked from public listing, but you retain read-only access to your enrolled content.
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}

      <div className="learn-layout">
        <aside className="card learn-sidebar">
          <h3>Course Content</h3>

          {(course.modules || []).map((mod, mIdx) => (
            <div key={mod._id} className="learn-module">
              <div className="learn-module-title">
                {mIdx + 1}. {mod.title}
              </div>
              <ul className="learn-lesson-list">
                {(mod.lessons || []).map((lesson) => {
                  const done = completedSet.has(lesson._id.toString());
                  const isCurrent = activeLesson?._id === lesson._id;
                  return (
                    <li key={lesson._id}>
                      <button
                        type="button"
                        className={`learn-lesson-btn ${isCurrent ? 'active' : ''}`}
                        onClick={() => setActiveLesson(lesson)}
                      >
                        <span className={`tick ${done ? 'tick-done' : ''}`}>
                          {done ? '✓' : '○'}
                        </span>
                        <span className="learn-lesson-name">{lesson.title}</span>
                      </button>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}

          <div className="learn-quizzes-section">
            <h3>Quizzes</h3>
            {quizzes.length === 0 ? (
              <p className="muted-text">No quizzes available.</p>
            ) : (
              <ul className="learn-quiz-list">
                {quizzes.map((quiz) => (
                  <li key={quiz._id}>
                    <Link
                      to={`/quizzes/${quiz._id}/attempt`}
                      className="quiz-nav-link"
                    >
                      <span>{quiz.title}</span>
                      <span className="pill pill-muted">
                        Pass: {quiz.passPercentage}%
                      </span>
                    </Link>
                  </li>
                ))}
              </ul>
            )}
          </div>
        </aside>

        <main className="card learn-viewer">
          {!activeLesson ? (
            <p className="empty-state">Select a lesson from the sidebar to begin.</p>
          ) : (
            <>
              <div className="lesson-viewer-header">
                <div>
                  <span className="pill">{activeLesson.contentType}</span>
                  <span className="muted-text">
                    {activeLesson.durationMinutes || 0} min
                  </span>
                </div>
                <button
                  type="button"
                  className={`btn ${isCompleted ? 'btn-outline' : 'btn-primary'}`}
                  onClick={handleToggleComplete}
                  disabled={toggling}
                >
                  {toggling
                    ? 'Updating...'
                    : isCompleted
                    ? 'Completed (Mark Incomplete)'
                    : 'Mark Complete'}
                </button>
              </div>

              <h2>{activeLesson.title}</h2>

              <div className="lesson-content-body">
                {activeLesson.contentType === 'text' && (
                  <div className="lesson-text-content">{activeLesson.content}</div>
                )}

                {activeLesson.contentType === 'video' && (
                  <div className="lesson-resource-box">
                    <p>Video Resource:</p>
                    <a
                      href={activeLesson.content}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-primary"
                    >
                      Open Video
                    </a>
                    <p className="muted-text url-preview">{activeLesson.content}</p>
                  </div>
                )}

                {activeLesson.contentType === 'link' && (
                  <div className="lesson-resource-box">
                    <p>External Reading / Resource:</p>
                    <a
                      href={activeLesson.content}
                      target="_blank"
                      rel="noreferrer"
                      className="btn btn-primary"
                    >
                      Open External Resource
                    </a>
                    <p className="muted-text url-preview">{activeLesson.content}</p>
                  </div>
                )}
              </div>

              <div className="lesson-nav-footer">
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={activeIndex <= 0}
                  onClick={() => setActiveLesson(orderedLessons[activeIndex - 1])}
                >
                  Previous Lesson
                </button>
                <button
                  type="button"
                  className="btn btn-outline"
                  disabled={
                    activeIndex === -1 || activeIndex >= orderedLessons.length - 1
                  }
                  onClick={() => setActiveLesson(orderedLessons[activeIndex + 1])}
                >
                  Next Lesson
                </button>
              </div>
            </>
          )}
        </main>
      </div>
    </div>
  );
};

export default Learn;
