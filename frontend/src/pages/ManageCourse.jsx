import { useEffect, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import http from '../api/http.js';
import { useCourses } from '../context/CourseContext.jsx';
import CourseForm from '../components/CourseForm.jsx';
import ModuleEditor from '../components/ModuleEditor.jsx';
import QuizForm from '../components/QuizForm.jsx';
import StatusBadge from '../components/StatusBadge.jsx';
import DataTable from '../components/DataTable.jsx';
import Pagination from '../components/Pagination.jsx';

const ManageCourse = () => {
  const { id } = useParams();
  const { updateCourse, submitCourse } = useCourses();

  const [course, setCourse] = useState(null);
  const [quizzes, setQuizzes] = useState([]);
  const [loading, setLoading] = useState(true);
  const [savingDetails, setSavingDetails] = useState(false);
  const [showQuizForm, setShowQuizForm] = useState(false);
  const [editingQuiz, setEditingQuiz] = useState(null);
  const [savingQuiz, setSavingQuiz] = useState(false);
  const [selectedQuizAttempts, setSelectedQuizAttempts] = useState(null);
  const [attemptsPage, setAttemptsPage] = useState(1);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadCourseAndQuizzes = useCallback(async () => {
    setError('');
    try {
      const [courseRes, quizzesRes] = await Promise.all([
        http.get(`/courses/${id}`),
        http.get(`/courses/${id}/quizzes`)
      ]);
      setCourse(courseRes.course);
      setQuizzes(quizzesRes.quizzes || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [id]);

  useEffect(() => {
    setLoading(true);
    loadCourseAndQuizzes();
  }, [loadCourseAndQuizzes]);

  const loadQuizAttempts = async (quizId, quizTitle, page = 1) => {
    setError('');
    try {
      const data = await http.get(
        `/quizzes/${quizId}/attempts?page=${page}&limit=10`
      );
      setSelectedQuizAttempts({
        quizId,
        quizTitle,
        ...data
      });
      setAttemptsPage(page);
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUpdateDetails = async (payload) => {
    setError('');
    setMessage('');
    setSavingDetails(true);
    try {
      await updateCourse(id, payload);
      await loadCourseAndQuizzes();
      setMessage('Course details updated.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingDetails(false);
    }
  };

  const handleSubmitCourse = async () => {
    setError('');
    setMessage('');
    try {
      await submitCourse(id);
      await loadCourseAndQuizzes();
      setMessage('Course submitted for admin approval.');
    } catch (err) {
      setError(err.message);
    }
  };

  const handleAddModule = async (payload) => {
    setError('');
    try {
      await http.post(`/courses/${id}/modules`, payload);
      await loadCourseAndQuizzes();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUpdateModule = async (moduleId, payload) => {
    setError('');
    try {
      await http.put(`/courses/${id}/modules/${moduleId}`, payload);
      await loadCourseAndQuizzes();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteModule = async (moduleId) => {
    setError('');
    try {
      await http.delete(`/courses/${id}/modules/${moduleId}`);
      await loadCourseAndQuizzes();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleCreateLesson = async (moduleId, payload) => {
    setError('');
    try {
      await http.post(`/courses/${id}/modules/${moduleId}/lessons`, payload);
      await loadCourseAndQuizzes();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleUpdateLesson = async (lessonId, payload) => {
    setError('');
    try {
      await http.put(`/lessons/${lessonId}`, payload);
      await loadCourseAndQuizzes();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleDeleteLesson = async (lessonId) => {
    setError('');
    try {
      await http.delete(`/lessons/${lessonId}`);
      await loadCourseAndQuizzes();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleSaveQuiz = async (payload) => {
    setError('');
    setSavingQuiz(true);
    try {
      if (editingQuiz) {
        await http.put(`/quizzes/${editingQuiz._id}`, payload);
      } else {
        await http.post(`/courses/${id}/quizzes`, payload);
      }
      setShowQuizForm(false);
      setEditingQuiz(null);
      await loadCourseAndQuizzes();
      setMessage(editingQuiz ? 'Quiz updated.' : 'Quiz created.');
    } catch (err) {
      setError(err.message);
    } finally {
      setSavingQuiz(false);
    }
  };

  const handleDeleteQuiz = async (quizId) => {
    setError('');
    try {
      await http.delete(`/quizzes/${quizId}`);
      if (selectedQuizAttempts?.quizId === quizId) {
        setSelectedQuizAttempts(null);
      }
      await loadCourseAndQuizzes();
    } catch (err) {
      setError(err.message);
    }
  };

  if (loading) {
    return <div className="container page">Loading course studio...</div>;
  }

  if (!course) {
    return (
      <div className="container page">
        <div className="alert alert-error">{error || 'Course not found.'}</div>
        <Link to="/instructor" className="btn btn-outline">
          Back to Instructor Studio
        </Link>
      </div>
    );
  }

  const isBlocked = course.status === 'blocked';

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <Link to="/instructor" className="back-link">
            &larr; Back to Instructor Studio
          </Link>
          <div className="title-with-badge">
            <h1>{course.title}</h1>
            <StatusBadge status={course.status} />
          </div>
        </div>
        <div className="btn-group">
          <Link to={`/courses/${course._id}`} className="btn btn-outline">
            Preview
          </Link>
          {course.status === 'draft' && (
            <button
              type="button"
              className="btn btn-primary"
              onClick={handleSubmitCourse}
            >
              Submit for Approval
            </button>
          )}
        </div>
      </div>

      {isBlocked && (
        <div className="alert alert-error">
          This course is blocked and cannot be edited. Reason:{' '}
          {course.blockedReason || 'Policy violation'}
        </div>
      )}

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      <section className="card section-block">
        <h2>Course Details</h2>
        <CourseForm
          initialValues={course}
          onSubmit={handleUpdateDetails}
          submitLabel="Save Changes"
          loading={savingDetails}
          disabled={isBlocked}
        />
      </section>

      <section className="section-block">
        <h2>Modules &amp; Lessons</h2>
        <ModuleEditor
          modules={course.modules || []}
          disabled={isBlocked}
          onAddModule={handleAddModule}
          onUpdateModule={handleUpdateModule}
          onDeleteModule={handleDeleteModule}
          onCreateLesson={handleCreateLesson}
          onUpdateLesson={handleUpdateLesson}
          onDeleteLesson={handleDeleteLesson}
        />
      </section>

      <section className="card section-block">
        <div className="section-header-row">
          <h2>Course Quizzes</h2>
          {!isBlocked && (
            <button
              type="button"
              className="btn btn-primary btn-sm"
              onClick={() => {
                setEditingQuiz(null);
                setShowQuizForm((prev) => !prev);
              }}
            >
              {showQuizForm && !editingQuiz ? 'Close Form' : '+ Create Quiz'}
            </button>
          )}
        </div>

        {(showQuizForm || editingQuiz) && !isBlocked && (
          <div className="nested-panel">
            <h3>{editingQuiz ? 'Edit Quiz' : 'New Quiz'}</h3>
            <QuizForm
              initialValues={editingQuiz}
              modules={course.modules || []}
              onSubmit={handleSaveQuiz}
              onCancel={() => {
                setShowQuizForm(false);
                setEditingQuiz(null);
              }}
              submitLabel={editingQuiz ? 'Update Quiz' : 'Create Quiz'}
              loading={savingQuiz}
            />
          </div>
        )}

        {quizzes.length === 0 ? (
          <p className="empty-state">No quizzes created for this course yet.</p>
        ) : (
          <div className="quiz-admin-list">
            {quizzes.map((quiz) => (
              <div key={quiz._id} className="quiz-admin-row">
                <div>
                  <strong>{quiz.title}</strong>
                  <p className="muted-text">
                    {quiz.questions?.length || 0} questions &bull; Pass:{' '}
                    {quiz.passPercentage}% &bull; Max attempts:{' '}
                    {quiz.maxAttempts === 0 ? 'Unlimited' : quiz.maxAttempts}
                  </p>
                </div>
                <div className="btn-group">
                  <button
                    type="button"
                    className="btn btn-outline btn-sm"
                    onClick={() => loadQuizAttempts(quiz._id, quiz.title, 1)}
                  >
                    View Attempts
                  </button>
                  {!isBlocked && (
                    <>
                      <button
                        type="button"
                        className="btn btn-outline btn-sm"
                        onClick={() => {
                          setEditingQuiz(quiz);
                          setShowQuizForm(false);
                        }}
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        className="btn btn-danger btn-sm"
                        onClick={() => handleDeleteQuiz(quiz._id)}
                      >
                        Delete
                      </button>
                    </>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}

        {selectedQuizAttempts && (
          <div className="nested-panel">
            <div className="section-header-row">
              <h3>Attempts: {selectedQuizAttempts.quizTitle}</h3>
              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => setSelectedQuizAttempts(null)}
              >
                Close
              </button>
            </div>
            <DataTable
              rows={selectedQuizAttempts.attempts || []}
              emptyMessage="No student attempts yet."
              columns={[
                {
                  key: 'student',
                  label: 'Student',
                  render: (row) => row.student?.name || 'Student'
                },
                {
                  key: 'email',
                  label: 'Email',
                  render: (row) => row.student?.email || '-'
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
                  label: 'Result',
                  render: (row) => (
                    <span
                      className={`status-badge ${
                        row.passed ? 'status-approved' : 'status-blocked'
                      }`}
                    >
                      {row.passed ? 'Passed' : 'Failed'}
                    </span>
                  )
                }
              ]}
            />
            <Pagination
              page={attemptsPage}
              totalPages={selectedQuizAttempts.totalPages || 1}
              onPageChange={(p) =>
                loadQuizAttempts(
                  selectedQuizAttempts.quizId,
                  selectedQuizAttempts.quizTitle,
                  p
                )
              }
            />
          </div>
        )}
      </section>
    </div>
  );
};

export default ManageCourse;
