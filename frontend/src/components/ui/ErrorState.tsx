import { AlertCircle } from 'lucide-react';

interface Props {
  title?: string;
  message: string;
  retry?: () => void;
}

export default function ErrorState({ title = 'Something went wrong', message, retry }: Props) {
  return (
    <div className="dv-error-state text-center p-5">
      <AlertCircle size={48} color="#f87171" className="mb-3" />
      <h5 className="text-danger mb-2">{title}</h5>
      <p className="text-muted mb-3">{message}</p>
      {retry && (
        <button className="btn dv-btn-secondary" onClick={retry}>
          Try Again
        </button>
      )}
    </div>
  );
}
