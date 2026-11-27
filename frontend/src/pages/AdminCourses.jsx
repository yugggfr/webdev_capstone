import { useEffect, useState, useCallback } from 'react';
import { Link } from 'react-router-dom';
import http from '../api/http.js';
import DataTable from '../components/DataTable.jsx';
import Pagination from '../components/Pagination.jsx';
import StatusBadge from '../components/StatusBadge.jsx';

const AdminCourses = () => {
  const [courses, setCourses] = useState([]);
  const [statusFilter, setStatusFilter] = useState('pending');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [blockingCourseId, setBlockingCourseId] = useState(null);
  const [blockReason, setBlockReason] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadCourses = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        status: statusFilter,
        page: String(page),
        limit: '10'
      });
      if (search.trim()) {
        params.set('search', search.trim());
      }
      const data = await http.get(`/admin/courses?${params.toString()}`);
      setCourses(data.courses || []);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [statusFilter, search, page]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadCourses();
    }, 250);
    return () => clearTimeout(timer);
  }, [loadCourses]);

  const handleApprove = async (courseId) => {
    setError('');
    setMessage('');
    try {
      await http.patch(`/admin/courses/${courseId}/approve`);
      setMessage('Course approved.');
      await loadCourses();
    } catch (err) {
      setError(err.message);
    }
  };

  const handleBlockSubmit = async (e) => {
    e.preventDefault();
    if (!blockReason.trim()) {
      setError('Please enter a reason to block this course.');
      return;
    }

    setError('');
    setMessage('');
    try {
      await http.patch(`/admin/courses/${blockingCourseId}/block`, {
        reason: blockReason.trim()
      });
      setBlockingCourseId(null);
      setBlockReason('');
      setMessage('Course blocked.');
      await loadCourses();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <h1>Course Moderation</h1>
          <p className="muted-text">
            Review pending courses, approve submissions, or block policy violations.
          </p>
        </div>
      </div>

      <div className="card filters-bar">
        <input
          type="text"
          className="input"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search courses by title or category..."
        />

        <select
          className="input filter-select"
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="pending">Pending Queue</option>
          <option value="approved">Approved</option>
          <option value="blocked">Blocked</option>
          <option value="draft">Draft</option>
          <option value="all">All Courses</option>
        </select>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      {blockingCourseId && (
        <form className="card section-block form" onSubmit={handleBlockSubmit}>
          <h3>Block Course</h3>
          <div className="form-group">
            <label htmlFor="block-reason">Reason for blocking</label>
            <input
              id="block-reason"
              type="text"
              className="input"
              value={blockReason}
              onChange={(e) => setBlockReason(e.target.value)}
              placeholder="Explain why this course is being blocked..."
              required
            />
          </div>
          <div className="btn-group">
            <button type="submit" className="btn btn-danger btn-sm">
              Confirm Block
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                setBlockingCourseId(null);
                setBlockReason('');
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="card section-block">
        {loading ? (
          <div className="loading-box">Loading courses...</div>
        ) : (
          <>
            <DataTable
              rows={courses}
              emptyMessage="No courses found for this filter."
              columns={[
                {
                  key: 'title',
                  label: 'Title',
                  render: (row) => (
                    <Link to={`/courses/${row._id}`}>{row.title}</Link>
                  )
                },
                { key: 'category', label: 'Category' },
                {
                  key: 'instructor',
                  label: 'Instructor',
                  render: (row) => row.instructor?.name || 'Unknown'
                },
                {
                  key: 'status',
                  label: 'Status',
                  render: (row) => <StatusBadge status={row.status} />
                },
                {
                  key: 'blockedReason',
                  label: 'Notes',
                  render: (row) => row.blockedReason || '-'
                },
                {
                  key: 'actions',
                  label: 'Actions',
                  render: (row) => (
                    <div className="btn-group">
                      {row.status !== 'approved' && (
                        <button
                          type="button"
                          className="btn btn-primary btn-sm"
                          onClick={() => handleApprove(row._id)}
                        >
                          Approve
                        </button>
                      )}
                      {row.status !== 'blocked' && (
                        <button
                          type="button"
                          className="btn btn-danger btn-sm"
                          onClick={() => {
                            setBlockingCourseId(row._id);
                            setBlockReason('');
                          }}
                        >
                          Block
                        </button>
                      )}
                    </div>
                  )
                }
              ]}
            />
            <Pagination
              page={page}
              totalPages={totalPages}
              onPageChange={setPage}
            />
          </>
        )}
      </div>
    </div>
  );
};

export default AdminCourses;
