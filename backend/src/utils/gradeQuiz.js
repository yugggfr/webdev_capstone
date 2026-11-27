export const gradeQuiz = (quiz, submittedAnswers = []) => {
  const answerMap = new Map();
  for (const item of submittedAnswers) {
    if (item && item.questionId) {
      answerMap.set(item.questionId.toString(), item.selectedOptionIndex);
    }
  }

  let score = 0;
  let totalPoints = 0;
  const gradedAnswers = [];
  const breakdown = [];

  for (const question of quiz.questions) {
    const qId = question._id.toString();
    const points = Number(question.points || 1);
    totalPoints += points;

    const rawSelection = answerMap.has(qId) ? answerMap.get(qId) : -1;
    const selectedOptionIndex = Number.isInteger(rawSelection) ? rawSelection : -1;
    const isCorrect = selectedOptionIndex === question.correctOptionIndex;
    const pointsAwarded = isCorrect ? points : 0;
    score += pointsAwarded;

    gradedAnswers.push({
      questionId: question._id,
      selectedOptionIndex,
      isCorrect,
      pointsAwarded
    });

    breakdown.push({
      questionId: question._id,
      text: question.text,
      options: question.options,
      selectedOptionIndex,
      correctOptionIndex: question.correctOptionIndex,
      isCorrect,
      points,
      pointsAwarded
    });
  }

  const percentage = totalPoints > 0 ? Math.round((score / totalPoints) * 100) : 0;
  const passed = percentage >= quiz.passPercentage;

  return {
    answers: gradedAnswers,
    breakdown,
    score,
    totalPoints,
    percentage,
    passed
  };
};

export default gradeQuiz;
