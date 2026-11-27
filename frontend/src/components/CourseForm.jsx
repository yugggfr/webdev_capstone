import { useState, useEffect } from 'react';

const CourseForm = ({
  initialValues,
  onSubmit,
  submitLabel = 'Save Course',
  loading = false,
  disabled = false
}) => {
  const [title, setTitle] = useState('');
  const [description, setDescription] = useState('');
  const [category, setCategory] = useState('');
  const [level, setLevel] = useState('beginner');
  const [thumbnailUrl, setThumbnailUrl] = useState('');
  const [validationError, setValidationError] = useState('');

  useEffect(() => {
    if (initialValues) {
      setTitle(initialValues.title || '');
      setDescription(initialValues.description || '');
      setCategory(initialValues.category || '');
      setLevel(initialValues.level || 'beginner');
      setThumbnailUrl(initialValues.thumbnailUrl || '');
    }
  }, [initialValues]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setValidationError('');

    if (!title.trim() || !description.trim() || !category.trim()) {
      setValidationError('Title, description, and category are required.');
      return;
    }

    onSubmit({
      title: title.trim(),
      description: description.trim(),
      category: category.trim(),
      level,
      thumbnailUrl: thumbnailUrl.trim()
    });
  };

  return (
    <form className="form" onSubmit={handleSubmit}>
      {validationError && <div className="alert alert-error">{validationError}</div>}

      <div className="form-group">
        <label htmlFor="course-title">Course Title</label>
        <input
          id="course-title"
          type="text"
          className="input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          disabled={disabled || loading}
          placeholder="e.g. Full-Stack JavaScript Foundations"
          required
        />
      </div>

      <div className="form-row">
        <div className="form-group">
          <label htmlFor="course-category">Category</label>
          <input
            id="course-category"
            type="text"
            className="input"
            value={category}
            onChange={(e) => setCategory(e.target.value)}
            disabled={disabled || loading}
            placeholder="e.g. Web Development"
            required
          />
        </div>

        <div className="form-group">
          <label htmlFor="course-level">Level</label>
          <select
            id="course-level"
            className="input"
            value={level}
            onChange={(e) => setLevel(e.target.value)}
            disabled={disabled || loading}
          >
            <option value="beginner">Beginner</option>
            <option value="intermediate">Intermediate</option>
            <option value="advanced">Advanced</option>
          </select>
        </div>
      </div>

      <div className="form-group">
        <label htmlFor="course-thumb">Thumbnail URL (optional)</label>
        <input
          id="course-thumb"
          type="url"
          className="input"
          value={thumbnailUrl}
          onChange={(e) => setThumbnailUrl(e.target.value)}
          disabled={disabled || loading}
          placeholder="https://example.com/image.jpg"
        />
      </div>

      <div className="form-group">
        <label htmlFor="course-desc">Description</label>
        <textarea
          id="course-desc"
          className="input textarea"
          rows={4}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
          disabled={disabled || loading}
          placeholder="Describe what students will learn in this course..."
          required
        />
      </div>

      <div className="form-actions">
        <button
          type="submit"
          className="btn btn-primary"
          disabled={disabled || loading}
        >
          {loading ? 'Saving...' : submitLabel}
        </button>
      </div>
    </form>
  );
};

export default CourseForm;
