import { createContext, useContext, useState, useCallback } from 'react';
import http from '../api/http.js';

const CourseContext = createContext(null);

const DEFAULT_FILTERS = {
  search: '',
  category: '',
  level: '',
  status: 'all',
  page: 1,
  limit: 9
};

export const CourseProvider = ({ children }) => {
  const [courses, setCourses] = useState([]);
  const [myCourses, setMyCourses] = useState([]);
  const [currentCourse, setCurrentCourse] = useState(null);
  const [isEnrolled, setIsEnrolled] = useState(false);
  const [enrollments, setEnrollments] = useState([]);
  const [filters, setFilters] = useState(DEFAULT_FILTERS);
  const [pagination, setPagination] = useState({
    page: 1,
    limit: 9,
    total: 0,
    totalPages: 1
  });
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const clearError = useCallback(() => setError(''), []);

  const fetchCourses = useCallback(async (nextFilters) => {
    const activeFilters = nextFilters || filters;
    setLoading(true);
    setError('');
    try {
      const params = new URLSearchParams();
      if (activeFilters.search) params.set('search', activeFilters.search);
      if (activeFilters.category) params.set('category', activeFilters.category);
      if (activeFilters.level) params.set('level', activeFilters.level);
      if (activeFilters.status && activeFilters.status !== 'all') {
        params.set('status', activeFilters.status);
      }
      params.set('page', String(activeFilters.page || 1));
      params.set('limit', String(activeFilters.limit || 9));

      const data = await http.get(`/courses?${params.toString()}`);
      setCourses(data.courses || []);
      setPagination({
        page: data.page || 1,
        limit: data.limit || 9,
        total: data.total || 0,
        totalPages: data.totalPages || 1
      });
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, [filters]);

  const fetchCourseById = useCallback(async (id) => {
    setLoading(true);
    setError('');
    try {
      const data = await http.get(`/courses/${id}`);
      setCurrentCourse(data.course);
      setIsEnrolled(Boolean(data.isEnrolled));
      return data;
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchMyCourses = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await http.get('/courses/mine');
      setMyCourses(data.courses || []);
      return data.courses || [];
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const fetchMyEnrollments = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await http.get('/enrollments/mine');
      setEnrollments(data.enrollments || []);
      return data.enrollments || [];
    } catch (err) {
      setError(err.message);
      throw err;
    } finally {
      setLoading(false);
    }
  }, []);

  const createCourse = async (payload) => {
    const data = await http.post('/courses', payload);
    return data.course;
  };

  const updateCourse = async (id, payload) => {
    const data = await http.put(`/courses/${id}`, payload);
    setCurrentCourse((prev) =>
      prev && prev._id === id ? { ...prev, ...data.course } : prev
    );
    return data.course;
  };

  const deleteCourse = async (id) => {
    await http.delete(`/courses/${id}`);
    setMyCourses((prev) => prev.filter((c) => c._id !== id));
    setCourses((prev) => prev.filter((c) => c._id !== id));
  };

  const submitCourse = async (id) => {
    const data = await http.patch(`/courses/${id}/submit`);
    setCurrentCourse((prev) =>
      prev && prev._id === id ? { ...prev, ...data.course } : prev
    );
    setMyCourses((prev) =>
      prev.map((c) => (c._id === id ? { ...c, ...data.course } : c))
    );
    return data.course;
  };

  const enrollInCourse = async (courseId) => {
    const data = await http.post('/enrollments', { courseId });
    setIsEnrolled(true);
    return data.enrollment;
  };

  return (
    <CourseContext.Provider
      value={{
        courses,
        myCourses,
        currentCourse,
        isEnrolled,
        enrollments,
        filters,
        pagination,
        loading,
        error,
        setFilters,
        setCurrentCourse,
        clearError,
        fetchCourses,
        fetchCourseById,
        fetchMyCourses,
        fetchMyEnrollments,
        createCourse,
        updateCourse,
        deleteCourse,
        submitCourse,
        enrollInCourse
      }}
    >
      {children}
    </CourseContext.Provider>
  );
};

export const useCourses = () => {
  const context = useContext(CourseContext);
  if (!context) {
    throw new Error('useCourses must be used within a CourseProvider');
  }
  return context;
};
