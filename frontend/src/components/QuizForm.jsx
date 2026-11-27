import { useState, useEffect } from 'react';

const createEmptyQuestion = () => ({
  text: '',
  options: ['', ''],
  correctOptionIndex: 0,
  points: 1
});

const QuizForm = ({
  initialValues,
  modules = [],
  onSubmit,
  onCancel,
  submitLabel = 'Save Quiz',
  loading = false
}) => {
  const [title, setTitle] = useState('');
  const [moduleId, setModuleId] = useState('');
  const [passPercentage, setPassPercentage] = useState(70);
  const [maxAttempts, setMaxAttempts] = useState(3);
  const [questions, setQuestions] = useState([createEmptyQuestion()]);
  const [error, setError] = useState('');

  useEffect(() => {
    if (initialValues) {
      setTitle(initialValues.title || '');
      setModuleId(initialValues.moduleId || '');
      setPassPercentage(initialValues.passPercentage ?? 70);
      setMaxAttempts(initialValues.maxAttempts ?? 3);
      setQuestions(
        initialValues.questions && initialValues.questions.length > 0
          ? initialValues.questions.map((q) => ({
              text: q.text || '',
              options: q.options ? [...q.options] : ['', ''],
              correctOptionIndex: q.correctOptionIndex ?? 0,
              points: q.points ?? 1
            }))
          : [createEmptyQuestion()]
      );
    }
  }, [initialValues]);

  const updateQuestion = (index, updater) => {
    setQuestions((prev) =>
      prev.map((q, i) => (i === index ? updater(q) : q))
    );
  };

  const handleOptionChange = (qIndex, optIndex, value) => {
    updateQuestion(qIndex, (q) => ({
      ...q,
      options: q.options.map((opt, idx) => (idx === optIndex ? value : opt))
    }));
  };

  const addOption = (qIndex) => {
    updateQuestion(qIndex, (q) => ({
      ...q,
      options: [...q.options, '']
    }));
  };

  const removeOption = (qIndex, optIndex) => {
    updateQuestion(qIndex, (q) => {
      if (q.options.length <= 2) return q;
      const nextOptions = q.options.filter((_, idx) => idx !== optIndex);
      const nextCorrect =
        q.correctOptionIndex >= nextOptions.length
          ? 0
          : q.correctOptionIndex === optIndex
          ? 0
          : q.correctOptionIndex > optIndex
          ? q.correctOptionIndex - 1
          : q.correctOptionIndex;
      return {
        ...q,
        options: nextOptions,
        correctOptionIndex: nextCorrect
      };
    });
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setError('');

    if (!title.trim()) {
      setError('Quiz title is required.');
      return;
    }

    for (let i = 0; i < questions.length; i += 1) {
      const q = questions[i];
      if (!q.text.trim()) {
        setError(`Question ${i + 1} needs question text.`);
        return;
      }
      if (q.options.length < 2 || q.options.some((o) => !o.trim())) {
        setError(`Question ${i + 1} must have at least 2 non-empty options.`);
        return;
      }
    }

    onSubmit({
      title: title.trim(),
      moduleId: moduleId || null,
      passPercentage: Number(passPercentage),
      maxAttempts: Number(maxAttempts),
      questions: questions.map((q) => ({
        text: q.text.trim(),
        options: q.options.map((o) => o.trim()),
        correctOptionIndex: Number(q.correctOptionIndex),
        points: Math.max(1, Number(q.points) || 1)
      }))
    });
  };

  return (
    <form className="form quiz-form" onSubmit={handleSubmit}>
      {error && <div className="alert alert-error">{error}</div>}

      <div className="form-row">
        <div className="form-group">
          <label>Quiz Title</label>
          <input
            type="text"
            className="input"
            value={title}
            onChange={(e) => setTitle(e.target.value)}
            placeholder="e.g. Module 1 Assessment"
            required
          />
        </div>

        <div className="form-group">
          <label>Associated Module (optional)</label>
          <select
            className="input"
            value={moduleId}
            onChange={(e) => setModuleId(e.target.value)}
          >
            <option value="">Course-level Quiz</option>
            {modules.map((mod) => (
              <option key={mod._id} value={mod._id}>
                {mod.title}
              </option>
            ))}
          </select>
        </div>
      </div>

      <div className="form-row">
        <div className="form-group">
          <label>Pass Percentage (%)</label>
          <input
            type="number"
            min="0"
            max="100"
            className="input"
            value={passPercentage}
            onChange={(e) => setPassPercentage(e.target.value)}
          />
        </div>

        <div className="form-group">
          <label>Max Attempts (0 = unlimited)</label>
          <input
            type="number"
            min="0"
            className="input"
            value={maxAttempts}
            onChange={(e) => setMaxAttempts(e.target.value)}
          />
        </div>
      </div>

      <div className="quiz-questions-editor">
        <div className="section-header-row">
          <h4>Questions</h4>
          <button
            type="button"
            className="btn btn-outline btn-sm"
            onClick={() => setQuestions((prev) => [...prev, createEmptyQuestion()])}
          >
            + Add Question
          </button>
        </div>

        {questions.map((q, qIndex) => (
          <div key={qIndex} className="card question-editor-card">
            <div className="section-header-row">
              <strong>Question {qIndex + 1}</strong>
              {questions.length > 1 && (
                <button
                  type="button"
                  className="btn btn-danger btn-sm"
                  onClick={() =>
                    setQuestions((prev) => prev.filter((_, idx) => idx !== qIndex))
                  }
                >
                  Remove
                </button>
              )}
            </div>

            <div className="form-row">
              <div className="form-group">
                <label>Prompt</label>
                <input
                  type="text"
                  className="input"
                  value={q.text}
                  onChange={(e) =>
                    updateQuestion(qIndex, (item) => ({ ...item, text: e.target.value }))
                  }
                  placeholder="Enter question..."
                  required
                />
              </div>

              <div className="form-group form-group-sm">
                <label>Points</label>
                <input
                  type="number"
                  min="1"
                  className="input"
                  value={q.points}
                  onChange={(e) =>
                    updateQuestion(qIndex, (item) => ({
                      ...item,
                      points: e.target.value
                    }))
                  }
                />
              </div>
            </div>

            <div className="options-editor">
              <label>Options (select the correct answer)</label>
              {q.options.map((opt, optIndex) => (
                <div key={optIndex} className="option-editor-row">
                  <input
                    type="radio"
                    name={`correct-${qIndex}`}
                    checked={q.correctOptionIndex === optIndex}
                    onChange={() =>
                      updateQuestion(qIndex, (item) => ({
                        ...item,
                        correctOptionIndex: optIndex
                      }))
                    }
                    title="Mark as correct option"
                  />
                  <input
                    type="text"
                    className="input"
                    value={opt}
                    onChange={(e) =>
                      handleOptionChange(qIndex, optIndex, e.target.value)
                    }
                    placeholder={`Option ${optIndex + 1}`}
                    required
                  />
                  {q.options.length > 2 && (
                    <button
                      type="button"
                      className="btn btn-outline btn-sm"
                      onClick={() => removeOption(qIndex, optIndex)}
                    >
                      Remove
                    </button>
                  )}
                </div>
              ))}

              <button
                type="button"
                className="btn btn-outline btn-sm"
                onClick={() => addOption(qIndex)}
              >
                + Add Option
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className="form-actions">
        <button type="submit" className="btn btn-primary" disabled={loading}>
          {loading ? 'Saving...' : submitLabel}
        </button>
        {onCancel && (
          <button type="button" className="btn btn-outline" onClick={onCancel}>
            Cancel
          </button>
        )}
      </div>
    </form>
  );
};

export default QuizForm;
