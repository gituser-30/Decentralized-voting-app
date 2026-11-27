import { useToast } from '../../contexts/ToastContext';
import { CheckCircle, XCircle, AlertTriangle, Info } from 'lucide-react';

const iconMap = {
  success: <CheckCircle size={18} color="#4ade80" />,
  error: <XCircle size={18} color="#f87171" />,
  warning: <AlertTriangle size={18} color="#fbbf24" />,
  info: <Info size={18} color="#60a5fa" />,
};

export default function ToastContainer() {
  const { toasts, removeToast } = useToast();
  return (
    <div className="dv-toast-container position-fixed top-0 end-0 p-3" style={{ zIndex: 9999 }}>
      {toasts.map(toast => (
        <div key={toast.id} className={`dv-toast dv-toast-${toast.type} mb-2`}>
          <div className="d-flex align-items-start gap-2">
            <span className="mt-1">{iconMap[toast.type]}</span>
            <div className="flex-grow-1">
              <div className="dv-toast-title">{toast.title}</div>
              <div className="dv-toast-msg">{toast.message}</div>
            </div>
            <button className="btn-close btn-close-sm" onClick={() => removeToast(toast.id)} />
          </div>
        </div>
      ))}
    </div>
  );
}
