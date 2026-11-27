import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom';
import { AuthProvider, useAuth, getHomeRouteForRole } from './context/AuthContext.jsx';
import { CourseProvider } from './context/CourseContext.jsx';
import Navbar from './components/Navbar.jsx';
import ProtectedRoute from './components/ProtectedRoute.jsx';
import Login from './pages/Login.jsx';
import Register from './pages/Register.jsx';
import Courses from './pages/Courses.jsx';
import CourseDetail from './pages/CourseDetail.jsx';
import Learn from './pages/Learn.jsx';
import QuizAttempt from './pages/QuizAttempt.jsx';
import StudentDashboard from './pages/StudentDashboard.jsx';
import InstructorDashboard from './pages/InstructorDashboard.jsx';
import CreateCourse from './pages/CreateCourse.jsx';
import ManageCourse from './pages/ManageCourse.jsx';
import InstructorAnalytics from './pages/InstructorAnalytics.jsx';
import AdminDashboard from './pages/AdminDashboard.jsx';
import AdminCourses from './pages/AdminCourses.jsx';
import ManageUsers from './pages/ManageUsers.jsx';
import NotFound from './pages/NotFound.jsx';

const RootRedirect = () => {
  const { isAuthenticated, user, loading } = useAuth();
  if (loading) {
    return (
      <div className="page-center">
        <div className="spinner" aria-label="Loading" />
      </div>
    );
  }
  return (
    <Navigate
      to={isAuthenticated ? getHomeRouteForRole(user?.role) : '/login'}
      replace
    />
  );
};

const App = () => {
  return (
    <BrowserRouter>
      <AuthProvider>
        <CourseProvider>
          <div className="app-shell">
            <Navbar />
            <main className="app-main">
              <Routes>
                <Route path="/" element={<RootRedirect />} />
                <Route path="/login" element={<Login />} />
                <Route path="/register" element={<Register />} />

                <Route
                  element={
                    <ProtectedRoute allowedRoles={['student', 'instructor', 'admin']} />
                  }
                >
                  <Route path="/courses" element={<Courses />} />
                  <Route path="/courses/:id" element={<CourseDetail />} />
                </Route>

                <Route element={<ProtectedRoute allowedRoles={['student']} />}>
                  <Route path="/student" element={<StudentDashboard />} />
                  <Route path="/learn/:courseId" element={<Learn />} />
                  <Route path="/quizzes/:quizId/attempt" element={<QuizAttempt />} />
                </Route>

                <Route element={<ProtectedRoute allowedRoles={['instructor']} />}>
                  <Route path="/instructor" element={<InstructorDashboard />} />
                  <Route path="/instructor/courses/new" element={<CreateCourse />} />
                  <Route path="/instructor/courses/:id" element={<ManageCourse />} />
                  <Route
                    path="/instructor/analytics"
                    element={<InstructorAnalytics />}
                  />
                </Route>

                <Route element={<ProtectedRoute allowedRoles={['admin']} />}>
                  <Route path="/admin" element={<AdminDashboard />} />
                  <Route path="/admin/courses" element={<AdminCourses />} />
                  <Route path="/admin/users" element={<ManageUsers />} />
                </Route>

                <Route path="*" element={<NotFound />} />
              </Routes>
            </main>
          </div>
        </CourseProvider>
      </AuthProvider>
    </BrowserRouter>
  );
};

export default App;
