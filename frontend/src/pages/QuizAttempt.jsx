import { useEffect, useState, useCallback } from 'react';
import { Link, useParams } from 'react-router-dom';
import http from '../api/http.js';
import QuizPlayer from '../components/QuizPlayer.jsx';
import DataTable from '../components/DataTable.jsx';

const QuizAttempt = () => {
  const { quizId } = useParams();

  const [quiz, setQuiz] = useState(null);
  const [attempts, setAttempts] = useState([]);
  const [result, setResult] = useState(null);
  const [loading, setLoading] = useState(true);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');

  const loadQuizData = useCallback(async () => {
    setError('');
    try {
      const [quizRes, attemptsRes] = await Promise.all([
        http.get(`/quizzes/${quizId}`),
        http.get(`/quizzes/${quizId}/attempts/mine`)
      ]);
      setQuiz(quizRes.quiz);
      setAttempts(attemptsRes.attempts || []);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [quizId]);

  useEffect(() => {
    setLoading(true);
    loadQuizData();
  }, [loadQuizData]);

  const handleSubmit = async (answers) => {
    setSubmitting(true);
    setError('');
    try {
      const res = await http.post(`/quizzes/${quizId}/attempts`, { answers });
      setResult(res);
      await loadQuizData();
    } catch (err) {
      setError(err.message);
    } finally {
      setSubmitting(false);
    }
  };

  if (loading) {
    return <div className="container page">Loading quiz...</div>;
  }

  if (error && !quiz) {
    return (
      <div className="container page">
        <div className="alert alert-error">{error}</div>
        <Link to="/student" className="btn btn-outline">
          Back to Dashboard
        </Link>
      </div>
    );
  }

  if (!quiz) return null;

  const remainingAttempts =
    quiz.maxAttempts === 0
      ? 'Unlimited'
      : Math.max(0, quiz.maxAttempts - attempts.length);

  const canAttempt = quiz.maxAttempts === 0 || attempts.length < quiz.maxAttempts;

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <Link to={`/learn/${quiz.course}`} className="back-link">
            &larr; Back to Course
          </Link>
          <h1>{quiz.title}</h1>
          <p className="muted-text">
            Pass score: {quiz.passPercentage}% | Remaining attempts:{' '}
            <strong>{remainingAttempts}</strong>
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {result && (
        <div className="card section-block">
          <div className="result-summary">
            <div>
              <h2>
                Score: {result.score} / {result.totalPoints} ({result.percentage}%)
              </h2>
              <span
                className={`status-badge ${
                  result.passed ? 'status-approved' : 'status-blocked'
                }`}
              >
                {result.passed ? 'Passed' : 'Failed'}
              </span>
            </div>
          </div>

          <h3>Answer Breakdown</h3>
          <div className="breakdown-list">
            {(result.breakdown || []).map((item, idx) => (
              <div
                key={item.questionId}
                className={`breakdown-item ${
                  item.isCorrect ? 'breakdown-correct' : 'breakdown-wrong'
                }`}
              >
                <p>
                  <strong>
                    {idx + 1}. {item.text}
                  </strong>{' '}
                  ({item.pointsAwarded}/{item.points} pts)
                </p>
                <p>
                  Your answer:{' '}
                  <strong>
                    {item.options[item.selectedOptionIndex] ?? 'None'}
                  </strong>
                </p>
                {!item.isCorrect && (
                  <p>
                    Correct answer:{' '}
                    <strong>{item.options[item.correctOptionIndex]}</strong>
                  </p>
                )}
              </div>
            ))}
          </div>
        </div>
      )}

      {canAttempt ? (
        <div className="section-block">
          <QuizPlayer
            quiz={quiz}
            onSubmit={handleSubmit}
            submitting={submitting}
          />
        </div>
      ) : (
        <div className="card alert alert-warning">
          You have used all allowed attempts for this quiz.
        </div>
      )}

      <div className="card section-block">
        <h2>Your Past Attempts</h2>
        <DataTable
          rows={attempts}
          emptyMessage="You have not attempted this quiz yet."
          columns={[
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
            },
            {
              key: 'submittedAt',
              label: 'Submitted',
              render: (row) => new Date(row.submittedAt).toLocaleString()
            }
          ]}
        />
      </div>
    </div>
  );
};

export default QuizAttempt;
