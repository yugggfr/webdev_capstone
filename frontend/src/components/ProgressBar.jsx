const ProgressBar = ({ percentage = 0, label }) => {
  const clamped = Math.min(100, Math.max(0, Number(percentage) || 0));

  return (
    <div className="progress-wrapper">
      {label !== undefined && (
        <div className="progress-header">
          <span>{label}</span>
          <span>{clamped}%</span>
        </div>
      )}
      <div className="progress-track" role="progressbar" aria-valuenow={clamped} aria-valuemin={0} aria-valuemax={100}>
        <div className="progress-fill" style={{ width: `${clamped}%` }} />
      </div>
    </div>
  );
};

export default ProgressBar;
