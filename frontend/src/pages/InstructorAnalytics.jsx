import { useEffect, useState } from 'react';
import http from '../api/http.js';
import DataTable from '../components/DataTable.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

const InstructorAnalytics = () => {
  const [summary, setSummary] = useState(null);
  const [enrollmentsPerCourse, setEnrollmentsPerCourse] = useState([]);
  const [quizScores, setQuizScores] = useState([]);
  const [courseAverages, setCourseAverages] = useState([]);
  const [selectedCourseId, setSelectedCourseId] = useState('');
  const [distribution, setDistribution] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    const loadAnalytics = async () => {
      setLoading(true);
      setError('');
      try {
        const [summaryRes, enrollRes, quizRes] = await Promise.all([
          http.get('/analytics/instructor/summary'),
          http.get('/analytics/instructor/enrollments-per-course'),
          http.get('/analytics/instructor/quiz-scores')
        ]);

        setSummary(summaryRes);
        const courseList = enrollRes.courses || [];
        setEnrollmentsPerCourse(courseList);
        setQuizScores(quizRes.quizScores || []);
        setCourseAverages(quizRes.courseAverages || []);

        if (courseList.length > 0) {
          setSelectedCourseId(courseList[0]._id);
        }
      } catch (err) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    loadAnalytics();
  }, []);

  useEffect(() => {
    if (!selectedCourseId) {
      setDistribution([]);
      return;
    }

    http
      .get(`/analytics/instructor/course/${selectedCourseId}/progress`)
      .then((res) => setDistribution(res.distribution || []))
      .catch((err) => setError(err.message));
  }, [selectedCourseId]);

  if (loading) {
    return <div className="container page">Loading analytics...</div>;
  }

  const maxEnrollment = Math.max(
    1,
    ...enrollmentsPerCourse.map((c) => c.enrollmentCount || 0)
  );

  const maxBucketCount = Math.max(
    1,
    ...distribution.map((b) => b.count || 0)
  );

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <h1>Instructor Analytics</h1>
          <p className="muted-text">
            Enrollment, completion, and quiz performance across your courses.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {summary && (
        <div className="stats-grid">
          <div className="card stat-card">
            <span className="stat-label">Total Courses</span>
            <strong className="stat-value">{summary.totalCourses}</strong>
          </div>
          <div className="card stat-card">
            <span className="stat-label">Total Enrollments</span>
            <strong className="stat-value">{summary.totalEnrollments}</strong>
          </div>
          <div className="card stat-card">
            <span className="stat-label">Unique Students</span>
            <strong className="stat-value">{summary.totalUniqueStudents}</strong>
          </div>
          <div className="card stat-card">
            <span className="stat-label">Avg Quiz Score</span>
            <strong className="stat-value">
              {summary.overallAverageQuizPercentage}%
            </strong>
          </div>
        </div>
      )}

      <section className="card section-block">
        <h2>Enrollments &amp; Completion Rate by Course</h2>
        {enrollmentsPerCourse.length === 0 ? (
          <p className="empty-state">No courses available for analytics yet.</p>
        ) : (
          <>
            <div className="bar-chart">
              {enrollmentsPerCourse.map((item) => {
                const widthPct = Math.round(
                  ((item.enrollmentCount || 0) / maxEnrollment) * 100
                );
                return (
                  <div key={item._id} className="bar-row">
                    <div className="bar-label">{item.title}</div>
                    <div className="bar-track">
                      <div
                        className="bar-fill"
                        style={{ width: `${widthPct}%` }}
                      />
                    </div>
                    <div className="bar-value">
                      {item.enrollmentCount} enrolled ({item.completionRate}% completed)
                    </div>
                  </div>
                );
              })}
            </div>

            <DataTable
              rows={enrollmentsPerCourse}
              columns={[
                { key: 'title', label: 'Course' },
                {
                  key: 'status',
                  label: 'Status',
                  render: (row) => <StatusBadge status={row.status} />
                },
                { key: 'enrollmentCount', label: 'Enrollments' },
                { key: 'completedCount', label: 'Completed' },
                {
                  key: 'completionRate',
                  label: 'Completion Rate',
                  render: (row) => `${row.completionRate}%`
                }
              ]}
            />
          </>
        )}
      </section>

      <section className="card section-block">
        <div className="section-header-row">
          <h2>Student Progress Distribution</h2>
          {enrollmentsPerCourse.length > 0 && (
            <select
              className="input filter-select"
              value={selectedCourseId}
              onChange={(e) => setSelectedCourseId(e.target.value)}
            >
              {enrollmentsPerCourse.map((c) => (
                <option key={c._id} value={c._id}>
                  {c.title}
                </option>
              ))}
            </select>
          )}
        </div>

        {distribution.length === 0 ? (
          <p className="empty-state">Select a course to view progress distribution.</p>
        ) : (
          <div className="bar-chart">
            {distribution.map((bucket) => {
              const widthPct = Math.round(
                ((bucket.count || 0) / maxBucketCount) * 100
              );
              return (
                <div key={bucket.range} className="bar-row">
                  <div className="bar-label">{bucket.range}</div>
                  <div className="bar-track">
                    <div
                      className="bar-fill bar-fill-secondary"
                      style={{ width: `${widthPct}%` }}
                    />
                  </div>
                  <div className="bar-value">{bucket.count} students</div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      <section className="card section-block">
        <h2>Quiz Scores &amp; Pass Rates</h2>
        <DataTable
          rows={quizScores}
          keyField="quizId"
          emptyMessage="No quiz attempts recorded yet."
          columns={[
            { key: 'courseTitle', label: 'Course' },
            { key: 'quizTitle', label: 'Quiz' },
            { key: 'attemptCount', label: 'Attempts' },
            {
              key: 'averagePercentage',
              label: 'Average Score',
              render: (row) => `${row.averagePercentage}%`
            },
            {
              key: 'passRate',
              label: 'Pass Rate',
              render: (row) => `${row.passRate}%`
            }
          ]}
        />
      </section>

      <section className="card section-block">
        <h2>Average Quiz Score by Course</h2>
        <DataTable
          rows={courseAverages}
          keyField="courseId"
          emptyMessage="No course quiz averages available yet."
          columns={[
            { key: 'courseTitle', label: 'Course' },
            { key: 'attemptCount', label: 'Total Attempts' },
            {
              key: 'averagePercentage',
              label: 'Average Score',
              render: (row) => `${row.averagePercentage}%`
            }
          ]}
        />
      </section>
    </div>
  );
};

export default InstructorAnalytics;
