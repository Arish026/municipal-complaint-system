'use client';

import React, { useState } from 'react';
import {
  Building2,
  User,
  Wrench,
  BarChart3,
  Plus,
  Search,
  Menu,
  X,
  Home,
} from 'lucide-react';

export type PortalTab = 'citizen' | 'staff' | 'admin';

interface NavbarProps {
  activePortal: PortalTab;
  setActivePortal: (portal: PortalTab) => void;
  citizenTab?: 'submit' | 'track';
  setCitizenTab?: (tab: 'submit' | 'track') => void;
  onNewComplaintClick: () => void;
  onTrackClick: () => void;
  backendConnected?: boolean;
  onReconnect?: () => void;
}

export const Navbar: React.FC<NavbarProps> = ({
  activePortal,
  setActivePortal,
  citizenTab = 'submit',
  setCitizenTab,
  onNewComplaintClick,
  onTrackClick,
  backendConnected = false,
  onReconnect,
}) => {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const handlePortalSwitch = (portal: PortalTab, tab?: 'submit' | 'track') => {
    setActivePortal(portal);
    if (portal === 'citizen' && tab && setCitizenTab) {
      setCitizenTab(tab);
    }
    setMobileMenuOpen(false);
  };

  return (
    <>
      <header className="header-wrapper persistent-navbar">
        <div className="main-nav-bar">
          <div className="container nav-container">
            {/* Brand */}
            <div
              className="brand-section"
              onClick={() => handlePortalSwitch('citizen', 'submit')}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  handlePortalSwitch('citizen', 'submit');
                }
              }}
              role="button"
              tabIndex={0}
              aria-label="Navigate to Home"
            >
              <div className="brand-icon-box">
                <Building2 size={20} strokeWidth={2.2} />
              </div>
              <div className="brand-title-wrap">
                <span className="brand-title">
                  Karachi <span className="brand-accent">Redressal</span>
                </span>
                <span className="brand-subtitle">Municipal Services Portal</span>
              </div>
            </div>

            {/* Clean Navigation Rail */}
            <nav className="portal-tabs-nav" aria-label="Portal Selection">
              <button
                id="portal-nav-citizen"
                className={`portal-tab-btn ${activePortal === 'citizen' && citizenTab === 'submit' ? 'active' : ''}`}
                onClick={() => handlePortalSwitch('citizen', 'submit')}
              >
                <User size={14} strokeWidth={2.2} />
                <span>Citizen Portal</span>
              </button>

              <button
                id="portal-nav-track"
                className={`portal-tab-btn ${activePortal === 'citizen' && citizenTab === 'track' ? 'active' : ''}`}
                onClick={() => {
                  onTrackClick();
                  setMobileMenuOpen(false);
                }}
              >
                <Search size={14} strokeWidth={2.2} />
                <span>Live Tracker</span>
              </button>

              <button
                id="portal-nav-staff"
                className={`portal-tab-btn ${activePortal === 'staff' ? 'active' : ''}`}
                onClick={() => handlePortalSwitch('staff')}
              >
                <Wrench size={14} strokeWidth={2.2} />
                <span>Staff Workdesk</span>
              </button>

              <button
                id="portal-nav-admin"
                className={`portal-tab-btn ${activePortal === 'admin' ? 'active' : ''}`}
                onClick={() => handlePortalSwitch('admin')}
              >
                <BarChart3 size={14} strokeWidth={2.2} />
                <span>Dispatch Center</span>
              </button>
            </nav>

            {/* Minimal Right Actions */}
            <div className="nav-actions-desktop">
              <button
                type="button"
                className={`nav-status-chip ${backendConnected ? 'connected' : 'cached'}`}
                title={backendConnected ? 'Connected to live backend — click to refresh' : 'Using cached data — click to reconnect'}
                onClick={onReconnect}
              >
                <span className={`status-dot-pulse ${backendConnected ? 'dot-online' : 'dot-offline'}`} />
                <span>{backendConnected ? 'Live' : 'Offline'}</span>
              </button>

              <button
                id="btn-quick-file-complaint"
                className="btn-pill-primary btn-sm"
                onClick={onNewComplaintClick}
              >
                <Plus size={14} strokeWidth={2.5} />
                <span>Report Issue</span>
              </button>
            </div>

            <button
              id="mobile-nav-toggle"
              className="mobile-hamburger-btn"
              aria-label={mobileMenuOpen ? 'Close Menu' : 'Open Menu'}
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X size={20} /> : <Menu size={20} />}
            </button>
          </div>
        </div>

        {/* Mobile Drawer */}
      </header>

        {mobileMenuOpen && (
          <div className="mobile-drawer-overlay" onClick={() => setMobileMenuOpen(false)}>
            <div className="mobile-drawer-panel" onClick={(e) => e.stopPropagation()}>
              <div className="mobile-drawer-header">
                <div className="brand-section">
                  <div className="brand-icon-box sm">
                    <Building2 size={16} />
                  </div>
                  <div>
                    <div className="brand-title" style={{ fontSize: '0.98rem' }}>
                      Karachi <span style={{ color: '#047857' }}>Redressal</span>
                    </div>
                    <span className="brand-subtitle">Municipal Services</span>
                  </div>
                </div>
                <button className="btn-icon-close" onClick={() => setMobileMenuOpen(false)} aria-label="Close Menu">
                  <X size={18} />
                </button>
              </div>

              <div className="mobile-drawer-body">
                <div className="mobile-nav-group">
                  <button
                    className={`mobile-nav-item ${activePortal === 'citizen' && citizenTab === 'submit' ? 'active' : ''}`}
                    onClick={() => handlePortalSwitch('citizen', 'submit')}
                  >
                    <div className="mobile-item-icon"><User size={17} /></div>
                    <div className="mobile-item-text">
                      <strong>Citizen Portal</strong>
                      <span>Report civic issues &amp; get a ticket</span>
                    </div>
                  </button>

                  <button
                    className={`mobile-nav-item ${activePortal === 'citizen' && citizenTab === 'track' ? 'active' : ''}`}
                    onClick={() => {
                      onTrackClick();
                      setMobileMenuOpen(false);
                    }}
                  >
                    <div className="mobile-item-icon"><Search size={17} /></div>
                    <div className="mobile-item-text">
                      <strong>Live Tracker</strong>
                      <span>Check status &amp; progress timeline</span>
                    </div>
                  </button>

                  <button
                    className={`mobile-nav-item ${activePortal === 'staff' ? 'active' : ''}`}
                    onClick={() => handlePortalSwitch('staff')}
                  >
                    <div className="mobile-item-icon"><Wrench size={17} /></div>
                    <div className="mobile-item-text">
                      <strong>Staff Workdesk</strong>
                      <span>Assigned field jobs &amp; updates</span>
                    </div>
                  </button>

                  <button
                    className={`mobile-nav-item ${activePortal === 'admin' ? 'active' : ''}`}
                    onClick={() => handlePortalSwitch('admin')}
                  >
                    <div className="mobile-item-icon"><BarChart3 size={17} /></div>
                    <div className="mobile-item-text">
                      <strong>Dispatch Center</strong>
                      <span>Assign crews &amp; monitor SLAs</span>
                    </div>
                  </button>
                </div>

                <div className="mobile-drawer-actions">
                  <button
                    className="btn-pill-primary"
                    style={{ width: '100%', justifyContent: 'center' }}
                    onClick={() => {
                      onNewComplaintClick();
                      setMobileMenuOpen(false);
                    }}
                  >
                    <Plus size={15} strokeWidth={2.5} />
                    <span>Report Issue</span>
                  </button>
                </div>
              </div>
            </div>
          </div>
        )}


      {/* Mobile Bottom Nav */}
      <nav className="mobile-bottom-nav hide-on-desktop" aria-label="Mobile Navigation">
        <button
          className={`bottom-nav-item ${activePortal === 'citizen' && citizenTab === 'submit' ? 'active' : ''}`}
          onClick={() => handlePortalSwitch('citizen', 'submit')}
        >
          <Home size={18} />
          <span>Home</span>
        </button>

        <button className="bottom-nav-item" onClick={onNewComplaintClick}>
          <div className="bottom-nav-lodge-bubble">
            <Plus size={18} strokeWidth={3} />
          </div>
          <span>Report</span>
        </button>

        <button
          className={`bottom-nav-item ${activePortal === 'citizen' && citizenTab === 'track' ? 'active' : ''}`}
          onClick={onTrackClick}
        >
          <Search size={18} />
          <span>Track</span>
        </button>

        <button
          className={`bottom-nav-item ${activePortal === 'staff' ? 'active' : ''}`}
          onClick={() => setActivePortal('staff')}
        >
          <Wrench size={18} />
          <span>Staff</span>
        </button>

        <button
          className={`bottom-nav-item ${activePortal === 'admin' ? 'active' : ''}`}
          onClick={() => setActivePortal('admin')}
        >
          <BarChart3 size={18} />
          <span>Dispatch</span>
        </button>
      </nav>
    </>
  );
};
