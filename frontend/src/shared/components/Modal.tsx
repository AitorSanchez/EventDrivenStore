// src/shared/components/Modal.tsx
// ─────────────────────────────────────────────────────────────────────────────
// Simple modal dialog with backdrop. Renders children inside a centered container.
// ─────────────────────────────────────────────────────────────────────────────

import React from 'react';

interface Props {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: React.ReactNode;
}

export const Modal: React.FC<Props> = ({ isOpen, onClose, title, children }) => {
  if (!isOpen) return null;
  return (
    <div className="modal-backdrop" onClick={onClose}>
      <div className="modal-content" onClick={e => e.stopPropagation()}>
        {title && <h2 className="modal-title">{title}</h2>}
        {children}
        <button className="modal-close" onClick={onClose} aria-label="Close modal">
          ×
        </button>
      </div>
    </div>
  );
};
