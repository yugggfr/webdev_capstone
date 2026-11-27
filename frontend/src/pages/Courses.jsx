import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext.jsx';
import { useCourses } from '../context/CourseContext.jsx';
import CourseCard from '../components/CourseCard.jsx';
import SearchBar from '../components/SearchBar.jsx';
import Pagination from '../components/Pagination.jsx';

const Courses = () => {
  const { user } = useAuth();
  const {
    courses,
    pagination,
    filters,
    loading,
    error,
    setFilters,
    fetchCourses
  } = useCourses();

  const [searchInput, setSearchInput] = useState(filters.search || '');
  const [categoryInput, setCategoryInput] = useState(filters.category || '');

  useEffect(() => {
    const timer = setTimeout(() => {
      setFilters((prev) => {
        if (prev.search === searchInput && prev.category === categoryInput) {
          return prev;
        }
        return {
          ...prev,
          search: searchInput,
          category: categoryInput,
          page: 1
        };
      });
    }, 350);

    return () => clearTimeout(timer);
  }, [searchInput, categoryInput, setFilters]);

  useEffect(() => {
    fetchCourses(filters).catch(() => {});
  }, [filters, fetchCourses]);

  const handleLevelChange = (e) => {
    setFilters((prev) => ({ ...prev, level: e.target.value, page: 1 }));
  };

  const handleStatusChange = (e) => {
    setFilters((prev) => ({ ...prev, status: e.target.value, page: 1 }));
  };

  const handlePageChange = (nextPage) => {
    setFilters((prev) => ({ ...prev, page: nextPage }));
  };

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <h1>Explore Courses</h1>
          <p className="muted-text">
            Browse available courses ({pagination.total} found)
          </p>
        </div>
      </div>

      <div className="card filters-bar">
        <SearchBar
          value={searchInput}
          onChange={setSearchInput}
          onClear={() => setSearchInput('')}
          placeholder="Search by title, description, or category..."
        />

        <input
          type="text"
          className="input filter-input"
          value={categoryInput}
          onChange={(e) => setCategoryInput(e.target.value)}
          placeholder="Filter by category..."
        />

        <select
          className="input filter-select"
          value={filters.level}
          onChange={handleLevelChange}
        >
          <option value="">All Levels</option>
          <option value="beginner">Beginner</option>
          <option value="intermediate">Intermediate</option>
          <option value="advanced">Advanced</option>
        </select>

        {user?.role === 'admin' && (
          <select
            className="input filter-select"
            value={filters.status}
            onChange={handleStatusChange}
          >
            <option value="all">All Statuses</option>
            <option value="approved">Approved</option>
            <option value="pending">Pending</option>
            <option value="draft">Draft</option>
            <option value="blocked">Blocked</option>
          </select>
        )}
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      {loading ? (
        <div className="loading-box">Loading courses...</div>
      ) : courses.length === 0 ? (
        <div className="card empty-state">
          No courses matched your filters.
        </div>
      ) : (
        <>
          <div className="course-grid">
            {courses.map((course) => (
              <CourseCard
                key={course._id}
                course={course}
                showStatus={user?.role !== 'student'}
              />
            ))}
          </div>

          <Pagination
            page={pagination.page}
            totalPages={pagination.totalPages}
            onPageChange={handlePageChange}
          />
        </>
      )}
    </div>
  );
};

export default Courses;
