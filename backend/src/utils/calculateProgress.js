export const calculateProgress = (completedLessons, totalLessonsCount) => {
  if (!totalLessonsCount || totalLessonsCount <= 0) {
    return 0;
  }
  const uniqueCompleted = new Set(
    (completedLessons || []).map((id) => id.toString())
  );
  const ratio = (uniqueCompleted.size / totalLessonsCount) * 100;
  return Math.min(100, Math.round(ratio));
};

export default calculateProgress;
