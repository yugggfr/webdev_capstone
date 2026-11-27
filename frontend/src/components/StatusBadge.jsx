const StatusBadge = ({ status }) => {
  const normalized = (status || 'draft').toLowerCase();
  return (
    <span className={`status-badge status-${normalized}`}>
      {normalized}
    </span>
  );
};

export default StatusBadge;
