import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useCourses } from '../context/CourseContext.jsx';
import CourseForm from '../components/CourseForm.jsx';

const CreateCourse = () => {
  const { createCourse } = useCourses();
  const navigate = useNavigate();

  const [loading, setLoading] = useState(false);
  const [error, setError] = useState('');

  const handleCreate = async (payload) => {
    setError('');
    setLoading(true);
    try {
      const course = await createCourse(payload);
      navigate(`/instructor/courses/${course._id}`);
    } catch (err) {
      setError(err.message);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="container page">
      <div className="page-header">
        <div>
          <Link to="/instructor" className="back-link">
            &larr; Back to Instructor Studio
          </Link>
          <h1>Create New Course</h1>
          <p className="muted-text">
            Start with basic course information. New courses are saved as drafts.
          </p>
        </div>
      </div>

      {error && <div className="alert alert-error">{error}</div>}

      <div className="card section-block">
        <CourseForm
          onSubmit={handleCreate}
          submitLabel="Create Draft Course"
          loading={loading}
        />
      </div>
    </div>
  );
};

export default CreateCourse;
