import { Link } from 'react-router-dom';
import { useAuth, getHomeRouteForRole } from '../context/AuthContext.jsx';

const NotFound = () => {
  const { isAuthenticated, user } = useAuth();
  const homePath = isAuthenticated ? getHomeRouteForRole(user?.role) : '/login';

  return (
    <div className="container page page-center">
      <div className="card not-found-card">
        <h1>404</h1>
        <p className="muted-text">The page you requested could not be found.</p>
        <Link to={homePath} className="btn btn-primary">
          Go Home
        </Link>
      </div>
    </div>
  );
};

export default NotFound;
