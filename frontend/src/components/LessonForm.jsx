import { useState, useEffect } from 'react';

const LessonForm = ({
  initialValues,
  defaultOrder = 1,
  onSubmit,
  onCancel,
  submitLabel = 'Save Lesson',
  loading = false
}) => {
  const [title, setTitle] = useState('');
  const [contentType, setContentType] = useState('text');
  const [content, setContent] = useState('');
  const [durationMinutes, setDurationMinutes] = useState(10);
  const [order, setOrder] = useState(defaultOrder);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialValues) {
      setTitle(initialValues.title || '');
      setContentType(initialValues.contentType || 'text');
      setContent(initialValues.content || '');
      setDurationMinutes(initialValues.durationMinutes ?? 10);
      setOrder(initialValues.order ?? defaultOrder);
    } else {
      setTitle('');
      setContentType('text');
      setContent('');
      setDurationMinutes(10);
      setOrder(defaultOrder);
    }
  }, [initialValues, defaultOrder]);

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!title.trim() || !content.trim()) {
      setError('Lesson title and content are required.');
      return;
    }

    onSubmit({
      title: title.trim(),
      contentType,
      content: content.trim(),
      durationMinutes: Math.max(0, Number(durationMinutes) || 0),
      order: Number(order) || 1
    });
  };

  return (
    <form className="form sub-form" onSubmit={handleSubmit}>
      {error && <div className="alert alert-error">{error}</div>}

      <div className="form-row">
        <div className="form-group">
          <label>Lesson Title</label>
          <input
            type="text"
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Introduction to React State"
            required
          />
        </div>

        <div className="form-group">
          <label>Content Type</label>
          <select
            className="input"
            value={contentType}
            onChange={(e) => setContentType(e.target.value)}
          >
            <option value="text">Text Article</option>
            <option value="video">Video URL</option>
            <option value="link">External Link</option>
          </select>
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label>Duration (minutes)</label>
          <input
            type="number"
            min="0"
            className="input"
            value={durationMinutes}
            onChange={(e) => setDurationMinutes(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>Order</label>
          <input
            type="number"
            min="1"
            className="input"
            value={order}
            onChange={(e) => setOrder(e.target.value)}
          />
        </div>
      </div>

      <div className="form-group">
        <label>
          {contentType === 'text' ? 'Lesson Content' : 'Resource URL'}
        </label>
        {contentType === 'text' ? (
          <textarea
            className="input textarea"
            rows={4}
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="Write the lesson content..."
            required
          />
        ) : (
          <input
            type="url"
            className="input"
            value={content}
            onChange={(e) => setContent(e.target.value)}
            placeholder="https://..."
            required
          />
        )}
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary btn-sm" disabled={loading}>
          {loading ? 'Saving...' : submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-outline btn-sm" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
};

export default LessonForm;
