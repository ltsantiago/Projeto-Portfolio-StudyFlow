export default function ProgressBar({ value = 0, color = '#6366f1', label, showValue = true }) {
  const percent = Math.max(0, Math.min(100, Math.round(value)));
  return (
    <div className="progress-block">
      {(label || showValue) && (
        <div className="progress-label">
          {label && <span>{label}</span>}
          {showValue && <strong>{percent}%</strong>}
        </div>
      )}
      <div
        className="progress-track"
        role="progressbar"
        aria-valuemin={0}
        aria-valuemax={100}
        aria-valuenow={percent}
      >
        <div className="progress-fill" style={{ width: `${percent}%`, backgroundColor: color }} />
      </div>
    </div>
  );
}
