import { useState } from 'react';

const QuizPlayer = ({ quiz, onSubmit, submitting = false, disabled = false }) => {
  const [selections, setSelections] = useState({});
  const [validationError, setValidationError] = useState('');

  const handleSelect = (questionId, optionIndex) => {
    setSelections((prev) => ({
      ...prev,
      [questionId]: optionIndex
    }));
  };

  const handleSubmit = (e) => {
    e.preventDefault();
    setValidationError('');

    const unanswered = (quiz.questions || []).some(
      (q) => selections[q._id] === undefined
    );
    if (unanswered) {
      setValidationError('Please select an answer for every question.');
      return;
    }

    const answers = (quiz.questions || []).map((q) => ({
      questionId: q._id,
      selectedOptionIndex: selections[q._id]
    }));

    onSubmit(answers);
  };

  return (
    <form className="form quiz-player" onSubmit={handleSubmit}>
      {validationError && <div className="alert alert-error">{validationError}</div>}

      {(quiz.questions || []).map((question, qIndex) => (
        <div key={question._id} className="card question-card">
          <div className="question-card-header">
            <h4>
              {qIndex + 1}. {question.text}
            </h4>
            <span className="pill pill-muted">
              {question.points || 1} {question.points === 1 ? 'pt' : 'pts'}
            </span>
          </div>

          <div className="option-list">
            {(question.options || []).map((optionText, optIndex) => {
              const isSelected = selections[question._id] === optIndex;
              return (
                <label
                  key={optIndex}
                  className={`option-item ${isSelected ? 'option-selected' : ''}`}
                >
                  <input
                    type="radio"
                    name={`question-${question._id}`}
                    value={optIndex}
                    checked={isSelected}
                    onChange={() => handleSelect(question._id, optIndex)}
                    disabled={disabled || submitting}
                  />
                  <span>{optionText}</span>
                </label>
              );
            })}
          </div>
        </div>
      ))}

      <div className="form-actions">
        <button
          type="submit"
          className="btn btn-primary"
          disabled={disabled || submitting}
        >
          {submitting ? 'Submitting...' : 'Submit Quiz'}
        </button>
      </div>
    </form>
  );
};

export default QuizPlayer;
