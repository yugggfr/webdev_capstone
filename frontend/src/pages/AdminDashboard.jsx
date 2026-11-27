import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import http from '../api/http.js';

const AdminDashboard = () => {
  const [summary, setSummary] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  useEffect(() => {
    http
      .get('/admin/summary')
      .then((res) => setSummary(res))
      .catch((err) => setError(err.message))
      .finally(() => setLoading(false));
  }, []);

  if (loading) {
    return <div className="container page">Loading platform summary...</div>;
  }

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <h1>Admin Dashboard</h1>
          <p className="muted-text">
            Platform overview, course moderation, and user administration.
          </p>
        </div>
        <div className="btn-group">
          <Link to="/admin/courses" className="btn btn-primary">
            Review Course Queue
          </Link>
          <Link to="/admin/users" className="btn btn-outline">
            Manage Users
          </Link>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {summary && (
        <>
          <section className="section-block">
            <h2>Platform Totals</h2>
            <div className="stats-grid">
              <div className="card stat-card">
                <span className="stat-label">Total Users</span>
                <strong className="stat-value">{summary.totalUsers}</strong>
              </div>
              <div className="card stat-card">
                <span className="stat-label">Total Courses</span>
                <strong className="stat-value">{summary.totalCourses}</strong>
              </div>
              <div className="card stat-card">
                <span className="stat-label">Total Enrollments</span>
                <strong className="stat-value">{summary.totalEnrollments}</strong>
              </div>
              <div className="card stat-card">
                <span className="stat-label">Total Quiz Attempts</span>
                <strong className="stat-value">{summary.totalAttempts}</strong>
              </div>
            </div>
          </section>

          <section className="two-col-grid">
            <div className="card section-block">
              <h2>Users by Role</h2>
              <div className="kv-list">
                <div className="kv-row">
                  <span>Admins</span>
                  <strong>{summary.usersByRole?.admin || 0}</strong>
                </div>
                <div className="kv-row">
                  <span>Instructors</span>
                  <strong>{summary.usersByRole?.instructor || 0}</strong>
                </div>
                <div className="kv-row">
                  <span>Students</span>
                  <strong>{summary.usersByRole?.student || 0}</strong>
                </div>
              </div>
            </div>

            <div className="card section-block">
              <h2>Courses by Status</h2>
              <div className="kv-list">
                <div className="kv-row">
                  <span>Pending Review</span>
                  <strong>{summary.coursesByStatus?.pending || 0}</strong>
                </div>
                <div className="kv-row">
                  <span>Approved</span>
                  <strong>{summary.coursesByStatus?.approved || 0}</strong>
                </div>
                <div className="kv-row">
                  <span>Draft</span>
                  <strong>{summary.coursesByStatus?.draft || 0}</strong>
                </div>
                <div className="kv-row">
                  <span>Blocked</span>
                  <strong>{summary.coursesByStatus?.blocked || 0}</strong>
                </div>
              </div>
            </div>
          </section>
        </>
      )}
    </div>
  );
};

export default AdminDashboard;
