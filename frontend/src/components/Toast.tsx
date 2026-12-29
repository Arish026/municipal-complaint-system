'use client';

import React, { useEffect } from 'react';
import { CheckCircle2, AlertCircle, Info, X } from 'lucide-react';

export interface ToastItem {
  id: string;
  type: 'success' | 'error' | 'info';
  message: string;
  subMessage?: string;
}

interface ToastContainerProps {
  toasts: ToastItem[];
  onDismiss: (id: string) => void;
}

export const ToastContainer: React.FC<ToastContainerProps> = ({ toasts, onDismiss }) => {
  return (
    <div className="toast-viewport" aria-live="polite" aria-atomic="true">
      {toasts.map((toast) => (
        <ToastCard key={toast.id} toast={toast} onDismiss={() => onDismiss(toast.id)} />
      ))}
    </div>
  );
};

const ToastCard: React.FC<{ toast: ToastItem; onDismiss: () => void }> = ({
  toast,
  onDismiss,
}) => {
  const onDismissRef = React.useRef(onDismiss);
  useEffect(() => {
    onDismissRef.current = onDismiss;
  }, [onDismiss]);

  useEffect(() => {
    const duration = toast.type === 'error' ? 5500 : 4000;
    const timer = setTimeout(() => {
      onDismissRef.current();
    }, duration);
    return () => clearTimeout(timer);
  }, [toast.type]);

  const getIcon = () => {
    switch (toast.type) {
      case 'success':
        return <CheckCircle2 size={17} strokeWidth={2.4} className="toast-icon success" />;
      case 'error':
        return <AlertCircle size={17} strokeWidth={2.4} className="toast-icon error" />;
      default:
        return <Info size={17} strokeWidth={2.4} className="toast-icon info" />;
    }
  };

  return (
    <div className={`toast-card toast-${toast.type}`} role="alert">
      <div className="toast-icon-wrap">{getIcon()}</div>
      <div className="toast-content">
        <strong className="toast-title">{toast.message}</strong>
        {toast.subMessage && <span className="toast-subtext">{toast.subMessage}</span>}
      </div>
      <button
        type="button"
        className="toast-close-btn"
        onClick={onDismiss}
        aria-label="Dismiss message"
      >
        <X size={14} strokeWidth={2.4} />
      </button>
      <div
        className="toast-progress-bar"
        style={{ animationDuration: toast.type === 'error' ? '5.5s' : '4s' }}
      />
    </div>
  );
};
