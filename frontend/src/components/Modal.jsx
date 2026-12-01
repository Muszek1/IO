import React, { useEffect, useId } from 'react';

// Okno w układzie EventFormModal / EventDetailsModal z projektu referencyjnego.
export default function Modal({ title, onClose, children }) {
  const titleId = useId();

  useEffect(() => {
    const onKeyDown = (e) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [onClose]);

  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div
        className="modal modal-narrow"
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        onClick={(e) => e.stopPropagation()}
      >
        <div className="modal-header">
          <h2 id={titleId}>{title}</h2>
          <button type="button" className="btn-icon" onClick={onClose} aria-label="Zamknij">
            ✕
          </button>
        </div>
        {children}
      </div>
    </div>
  );
}
