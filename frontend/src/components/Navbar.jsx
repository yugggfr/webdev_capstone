import { Link, NavLink, useNavigate } from 'react-router-dom';
import { useAuth, getHomeRouteForRole } from '../context/AuthContext.jsx';

const Navbar = () => {
  const { user, isAuthenticated, logout } = useAuth();
  const navigate = useNavigate();

  const handleLogout = () => {
    logout();
    navigate('/login');
  };

  return (
    <header className="navbar">
      <div className="navbar-inner container">
        <Link
          to={isAuthenticated ? getHomeRouteForRole(user?.role) : '/login'}
          className="brand"
        >
          <span className="brand-mark">LH</span>
          <span>LearnHub</span>
        </Link>

        <nav className="nav-links">
          {isAuthenticated ? (
            <>
              <NavLink to="/courses" className="nav-link">
                Browse Courses
              </NavLink>

              {user?.role === 'student' && (
                <NavLink to="/student" className="nav-link">
                  My Learning
                </NavLink>
              )}

              {user?.role === 'instructor' && (
                <>
                  <NavLink to="/instructor" end className="nav-link">
                    Instructor Studio
                  </NavLink>
                  <NavLink to="/instructor/courses/new" className="nav-link">
                    Create Course
                  </NavLink>
                  <NavLink to="/instructor/analytics" className="nav-link">
                    Analytics
                  </NavLink>
                </>
              )}

              {user?.role === 'admin' && (
                <>
                  <NavLink to="/admin" end className="nav-link">
                    Dashboard
                  </NavLink>
                  <NavLink to="/admin/courses" className="nav-link">
                    Moderation
                  </NavLink>
                  <NavLink to="/admin/users" className="nav-link">
                    Users
                  </NavLink>
                </>
              )}
            </>
          ) : (
            <>
              <NavLink to="/login" className="nav-link">
                Login
              </NavLink>
              <NavLink to="/register" className="nav-link">
                Register
              </NavLink>
            </>
          )}
        </nav>

        {isAuthenticated && user && (
          <div className="nav-user">
            <span className="nav-user-meta">
              <strong>{user.name}</strong>
              <span className="role-pill">{user.role}</span>
            </span>
            <button
              type="button"
              className="btn btn-outline btn-sm"
              onClick={handleLogout}
            >
              Logout
            </button>
          </div>
        )}
      </div>
    </header>
  );
};

export default Navbar;
