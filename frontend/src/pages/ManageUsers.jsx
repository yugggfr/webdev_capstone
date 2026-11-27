import { useEffect, useState, useCallback } from 'react';
import http from '../api/http.js';
import { useAuth } from '../context/AuthContext.jsx';
import DataTable from '../components/DataTable.jsx';
import Pagination from '../components/Pagination.jsx';

const emptyUserForm = {
  name: '',
  email: '',
  password: '',
  role: 'student',
  isActive: true
};

const ManageUsers = () => {
  const { user: currentUser } = useAuth();

  const [users, setUsers] = useState([]);
  const [roleFilter, setRoleFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [totalPages, setTotalPages] = useState(1);
  const [formState, setFormState] = useState(emptyUserForm);
  const [editingUserId, setEditingUserId] = useState(null);
  const [showForm, setShowForm] = useState(false);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState('');
  const [message, setMessage] = useState('');

  const loadUsers = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams({
        page: String(page),
        limit: '10'
      });
      if (roleFilter) params.set('role', roleFilter);
      if (search.trim()) params.set('search', search.trim());

      const data = await http.get(`/users?${params.toString()}`);
      setUsers(data.users || []);
      setTotalPages(data.totalPages || 1);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  }, [page, roleFilter, search]);

  useEffect(() => {
    const timer = setTimeout(() => {
      loadUsers();
    }, 250);
    return () => clearTimeout(timer);
  }, [loadUsers]);

  const startCreate = () => {
    setEditingUserId(null);
    setFormState(emptyUserForm);
    setShowForm(true);
  };

  const startEdit = (target) => {
    setEditingUserId(target._id);
    setFormState({
      name: target.name || '',
      email: target.email || '',
      password: '',
      role: target.role || 'student',
      isActive: target.isActive
    });
    setShowForm(true);
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setError('');
    setMessage('');
    setSaving(true);

    try {
      if (editingUserId) {
        const payload = {
          name: formState.name.trim(),
          email: formState.email.trim(),
          role: formState.role,
          isActive: formState.isActive
        };
        if (formState.password.trim()) {
          payload.password = formState.password;
        }
        await http.put(`/users/${editingUserId}`, payload);
        setMessage('User updated.');
      } else {
        await http.post('/users', {
          name: formState.name.trim(),
          email: formState.email.trim(),
          password: formState.password,
          role: formState.role,
          isActive: formState.isActive
        });
        setMessage('User created.');
      }

      setShowForm(false);
      setEditingUserId(null);
      setFormState(emptyUserForm);
      await loadUsers();
    } catch (err) {
      setError(err.message);
    } finally {
      setSaving(false);
    }
  };

  const handleToggleStatus = async (target) => {
    setError('');
    setMessage('');
    try {
      await http.patch(`/users/${target._id}/status`, {
        isActive: !target.isActive
      });
      setMessage(
        `${target.name} is now ${!target.isActive ? 'active' : 'inactive'}.`
      );
      await loadUsers();
    } catch (err) {
      setError(err.message);
    }
  };

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <h1>Manage Users</h1>
          <p className="muted-text">
            Create accounts, assign roles, and activate or deactivate users.
          </p>
        </div>
        <button type="button" className="btn btn-primary" onClick={startCreate}>
          + Add User
        </button>
      </div>

      {error && <div className="alert alert-error">{error}</div>}
      {message && <div className="alert alert-success">{message}</div>}

      {showForm && (
        <form className="card section-block form" onSubmit={handleSubmit}>
          <h2>{editingUserId ? 'Edit User' : 'Create User'}</h2>
          <div className="form-row">
            <div className="form-group">
              <label>Full Name</label>
              <input
                type="text"
                className="input"
                value={formState.name}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, name: e.target.value }))
                }
                required
              />
            </div>

            <div className="form-group">
              <label>Email</label>
              <input
                type="email"
                className="input"
                value={formState.email}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, email: e.target.value }))
                }
                required
              />
            </div>
          </div>

          <div className="form-row">
            <div className="form-group">
              <label>
                {editingUserId ? 'New Password (optional)' : 'Password'}
              </label>
              <input
                type="password"
                className="input"
                value={formState.password}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, password: e.target.value }))
                }
                required={!editingUserId}
              />
            </div>

            <div className="form-group">
              <label>Role</label>
              <select
                className="input"
                value={formState.role}
                onChange={(e) =>
                  setFormState((prev) => ({ ...prev, role: e.target.value }))
                }
              >
                <option value="student">Student</option>
                <option value="instructor">Instructor</option>
                <option value="admin">Admin</option>
              </select>
            </div>
          </div>

          <div className="btn-group">
            <button type="submit" className="btn btn-primary btn-sm" disabled={saving}>
              {saving ? 'Saving...' : editingUserId ? 'Save User' : 'Create User'}
            </button>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={() => {
                setShowForm(false);
                setEditingUserId(null);
              }}
            >
              Cancel
            </button>
          </div>
        </form>
      )}

      <div className="card filters-bar">
        <input
          type="text"
          className="input"
          value={search}
          onChange={(e) => {
            setSearch(e.target.value);
            setPage(1);
          }}
          placeholder="Search by name or email..."
        />
        <select
          className="input filter-select"
          value={roleFilter}
          onChange={(e) => {
            setRoleFilter(e.target.value);
            setPage(1);
          }}
        >
          <option value="">All Roles</option>
          <option value="student">Students</option>
          <option value="instructor">Instructors</option>
          <option value="admin">Admins</option>
        </select>
      </div>

      <div className="card section-block">
        {loading ? (
          <div className="loading-box">Loading users...</div>
        ) : (
          <>
            <DataTable
              rows={users}
              emptyMessage="No users matched your search."
              columns={[
                { key: 'name', label: 'Name' },
                { key: 'email', label: 'Email' },
                {
                  key: 'role',
                  label: 'Role',
                  render: (row) => <span className="pill">{row.role}</span>
                },
                {
                  key: 'isActive',
                  label: 'Status',
                  render: (row) => (
                    <span
                      className={`status-badge ${
                        row.isActive ? 'status-approved' : 'status-blocked'
                      }`}
                    >
                      {row.isActive ? 'Active' : 'Inactive'}
                    </span>
                  )
                },
                {
                  key: 'actions',
                  label: 'Actions',
                  render: (row) => {
                    const isSelf = row._id === currentUser?._id;
                    return (
                      <div className="btn-group">
                        <button
                          type="button"
                          className="btn btn-outline btn-sm"
                          onClick={() => startEdit(row)}
                        >
                          Edit
                        </button>
                        <button
                          type="button"
                          className={`btn btn-sm ${
                            row.isActive ? 'btn-danger' : 'btn-primary'
                          }`}
                          disabled={isSelf && row.isActive}
                          onClick={() => handleToggleStatus(row)}
                        >
                          {row.isActive ? 'Deactivate' : 'Activate'}
                        </button>
                      </div>
                    );
                  }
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

export default ManageUsers;
