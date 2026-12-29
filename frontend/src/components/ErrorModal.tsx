'use client';

import React from 'react';
import { AlertCircle, X, ArrowRight } from 'lucide-react';

interface ErrorModalProps {
  isOpen: boolean;
  title?: string;
  errors: string[];
  onClose: () => void;
}

export const ErrorModal: React.FC<ErrorModalProps> = ({
  isOpen,
  title = 'Please check a few details',
  errors,
  onClose,
}) => {
  if (!isOpen || errors.length === 0) return null;

  return (
    <div className="modal-overlay error-modal-overlay" onClick={onClose} role="alertdialog" aria-modal="true">
      <div className="modal-dialog error-modal-dialog" onClick={(e) => e.stopPropagation()}>
        <div className="modal-header error-modal-header">
          <div style={{ display: 'flex', alignItems: 'center', gap: '0.65rem' }}>
            <div className="error-icon-bubble">
              <AlertCircle size={19} color="#b91c1c" strokeWidth={2.3} />
            </div>
            <div>
              <h3 className="modal-title" style={{ color: '#991b1b' }}>{title}</h3>
              <span style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                Fix these quick items to submit
              </span>
            </div>
          </div>
          <button type="button" className="modal-close-btn" onClick={onClose} aria-label="Close">
            <X size={16} />
          </button>
        </div>

        <div className="modal-body error-modal-body">
          <ul className="error-list">
            {errors.map((err, idx) => (
              <li key={idx} className="error-list-item">
                <span className="error-bullet">•</span>
                <span>{err}</span>
              </li>
            ))}
          </ul>
        </div>

        <div className="modal-footer error-modal-footer">
          <button
            type="button"
            className="btn-pill-primary btn-sm"
            style={{ background: 'linear-gradient(135deg, #b91c1c, #dc2626)' }}
            onClick={onClose}
          >
            <span>Fix Fields</span>
            <ArrowRight size={13} />
          </button>
        </div>
      </div>
    </div>
  );
};
