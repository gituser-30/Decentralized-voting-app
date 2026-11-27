interface Props {
  icon?: string;
  title: string;
  message: string;
  action?: { label: string; onClick: () => void };
}

export default function EmptyState({ icon = '🗳️', title, message, action }: Props) {
  return (
    <div className="dv-empty-state text-center p-5">
      <div className="dv-empty-icon mb-3">{icon}</div>
      <h5 className="dv-empty-title mb-2">{title}</h5>
      <p className="text-muted mb-3">{message}</p>
      {action && (
        <button className="btn dv-btn-primary" onClick={action.onClick}>
          {action.label}
        </button>
      )}
    </div>
  );
}
