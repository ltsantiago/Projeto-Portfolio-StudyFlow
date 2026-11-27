export function Spinner({ label = 'Carregando...' }) {
  return (
    <div className="spinner-wrapper" role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <span>{label}</span>
    </div>
  );
}

export function ErrorAlert({ message, onClose }) {
  if (!message) return null;
  return (
    <div className="alert alert-error" role="alert" data-testid="error-alert">
      <span className="alert-icon" aria-hidden="true">!</span>
      <span>{message}</span>
      {onClose && (
        <button type="button" className="icon-button" onClick={onClose} aria-label="Fechar aviso">
          ×
        </button>
      )}
    </div>
  );
}

export function EmptyState({ icon = '📚', title, description, action }) {
  return (
    <div className="empty-state">
      <span className="empty-icon" aria-hidden="true">{icon}</span>
      <h3>{title}</h3>
      {description && <p>{description}</p>}
      {action}
    </div>
  );
}
