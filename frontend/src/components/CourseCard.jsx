import { Link } from 'react-router-dom';
import StatusBadge from './StatusBadge.jsx';

const CourseCard = ({ course, showStatus = false, footer }) => {
  const descriptionPreview =
    course.description && course.description.length > 110
      ? `${course.description.slice(0, 110)}...`
      : course.description;

  return (
    <article className="card course-card">
      <div className="course-thumb">
        {course.thumbnailUrl ? (
          <img src={course.thumbnailUrl} alt={course.title} />
        ) : (
          <div className="course-thumb-placeholder">
            <span>{course.category || 'Course'}</span>
          </div>
        )}
      </div>

      <div className="course-card-body">
        <div className="course-meta-row">
          <span className="pill">{course.category}</span>
          <span className="pill pill-muted">{course.level}</span>
          {showStatus && <StatusBadge status={course.status} />}
        </div>

        <h3 className="course-card-title">{course.title}</h3>
        <p className="course-card-desc">{descriptionPreview}</p>

        <div className="course-card-instructor">
          By {course.instructor?.name || 'Instructor'}
        </div>

        <div className="course-card-footer">
          {footer || (
            <Link to={`/courses/${course._id}`} className="btn btn-primary btn-sm">
              View Details
            </Link>
          )}
        </div>
      </div>
    </article>
  );
};

export default CourseCard;
