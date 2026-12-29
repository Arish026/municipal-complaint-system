'use client';

import React from 'react';
import { Building2 } from 'lucide-react';

export const Footer: React.FC = () => {
  const jumpTo = (buttonId: string) => {
    const target = document.getElementById(buttonId);
    if (target) {
      target.click();
    }
  };

  return (
    <footer className="footer-wrapper compact-glass-footer">
      <div className="container footer-proper-row">
        <div className="footer-proper-brand">
          <span className="footer-brand-icon compact">
            <Building2 size={15} strokeWidth={2.2} />
          </span>
          <div className="footer-proper-text">
            <span className="footer-brand-title">Karachi Municipal Corporation</span>
            <span className="footer-brand-sub">Civic Redressal Portal &middot; &copy; 2026</span>
          </div>
        </div>

        <nav className="footer-proper-links hide-on-mobile" aria-label="Footer Navigation">
          <button type="button" onClick={() => jumpTo('portal-nav-citizen')}>Report</button>
          <button type="button" onClick={() => jumpTo('portal-nav-track')}>Track</button>
          <button type="button" onClick={() => jumpTo('portal-nav-staff')}>Staff</button>
          <button type="button" onClick={() => jumpTo('portal-nav-admin')}>Dispatch</button>
        </nav>

        <span className="footer-status-indicator">
          <span className="footer-pulse-dot" />
          <span>Operational</span>
        </span>
      </div>
    </footer>
  );
};
