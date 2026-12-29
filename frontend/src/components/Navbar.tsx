'use client';

import React, { useState } from 'react';
import {
  Building2,
  PlusCircle,
  Wrench,
  BarChart3,
  Search,
  Menu,
  X,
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

  const scrollTopSmooth = () => {
    if (typeof window !== 'undefined') {
      window.scrollTo({ top: 0, behavior: 'smooth' });
    }
  };

  const navItems = [
    {
      id: 'report',
      navDomId: 'portal-nav-citizen',
      label: 'Report',
      hint: 'Submit a new issue',
      icon: PlusCircle,
      active: activePortal === 'citizen' && citizenTab === 'submit',
      onClick: () => {
        setActivePortal('citizen');
        setCitizenTab?.('submit');
        onNewComplaintClick();
        setMobileMenuOpen(false);
        scrollTopSmooth();
      },
    },
    {
      id: 'track',
      navDomId: 'portal-nav-track',
      label: 'Track',
      hint: 'Check ticket status',
      icon: Search,
      active: activePortal === 'citizen' && citizenTab === 'track',
      onClick: () => {
        onTrackClick();
        setMobileMenuOpen(false);
        scrollTopSmooth();
      },
    },
    {
      id: 'staff',
      navDomId: 'portal-nav-staff',
      label: 'Staff',
      hint: 'Assigned field jobs',
      icon: Wrench,
      active: activePortal === 'staff',
      onClick: () => {
        setActivePortal('staff');
        setMobileMenuOpen(false);
        scrollTopSmooth();
      },
    },
    {
      id: 'dispatch',
      navDomId: 'portal-nav-admin',
      label: 'Dispatch',
      hint: 'Assign crews & SLAs',
      icon: BarChart3,
      active: activePortal === 'admin',
      onClick: () => {
        setActivePortal('admin');
        setMobileMenuOpen(false);
        scrollTopSmooth();
      },
    },
  ];

  return (
    <>
      <header className="header-wrapper persistent-navbar">
        <div className="main-nav-bar">
          <div className="container nav-container">
            {/* Brand */}
            <div
              className="brand-section"
              onClick={navItems[0].onClick}
              onKeyDown={(e) => {
                if (e.key === 'Enter' || e.key === ' ') {
                  e.preventDefault();
                  navItems[0].onClick();
                }
              }}
              role="button"
              tabIndex={0}
              aria-label="Go to Report Issue"
            >
              <div className="brand-icon-box">
                <Building2 size={19} strokeWidth={2.2} />
              </div>
              <div className="brand-title-wrap">
                <span className="brand-title">
                  Karachi <span className="brand-accent">Redressal</span>
                </span>
              </div>
            </div>

            {/* Consolidated 4-Tab Desktop Rail */}
            <nav className="portal-tabs-nav" aria-label="Portal Navigation">
              {navItems.map((item) => {
                const Icon = item.icon;
                return (
                  <button
                    key={item.id}
                    id={item.navDomId}
                    type="button"
                    className={`portal-tab-btn ${item.active ? 'active' : ''}`}
                    aria-current={item.active ? 'page' : undefined}
                    onClick={item.onClick}
                  >
                    <Icon size={14} strokeWidth={2.2} />
                    <span>{item.label}</span>
                  </button>
                );
              })}
            </nav>

            {/* Right Status Indicator */}
            <div className="nav-actions-desktop">
              <button
                type="button"
                className={`nav-status-chip ${backendConnected ? 'connected' : 'cached'}`}
                title={backendConnected ? 'Connected — click to refresh' : 'Offline — click to reconnect'}
                onClick={onReconnect}
              >
                <span className={`status-dot-pulse ${backendConnected ? 'dot-online' : 'dot-offline'}`} />
                <span>{backendConnected ? 'Live' : 'Offline'}</span>
              </button>
            </div>

            <button
              id="mobile-nav-toggle"
              type="button"
              className="mobile-hamburger-btn"
              aria-label={mobileMenuOpen ? 'Close Menu' : 'Open Menu'}
              onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            >
              {mobileMenuOpen ? <X size={19} /> : <Menu size={19} />}
            </button>
          </div>
        </div>
      </header>

      {/* Full-Viewport Liquid Glass Mobile Drawer */}
      {mobileMenuOpen && (
        <div className="mobile-drawer-overlay" onClick={() => setMobileMenuOpen(false)}>
          <div className="mobile-drawer-panel" onClick={(e) => e.stopPropagation()}>
            <div className="mobile-drawer-header">
              <div className="brand-section">
                <div className="brand-icon-box sm">
                  <Building2 size={16} />
                </div>
                <div className="brand-title" style={{ fontSize: '0.98rem' }}>
                  Karachi <span style={{ color: '#047857' }}>Redressal</span>
                </div>
              </div>
              <button
                type="button"
                className="btn-icon-close"
                onClick={() => setMobileMenuOpen(false)}
                aria-label="Close Menu"
              >
                <X size={18} />
              </button>
            </div>

            <div className="mobile-drawer-body">
              <div className="mobile-nav-group">
                {navItems.map((item) => {
                  const Icon = item.icon;
                  return (
                    <button
                      key={item.id}
                      type="button"
                      className={`mobile-nav-item ${item.active ? 'active' : ''}`}
                      onClick={item.onClick}
                    >
                      <div className="mobile-item-icon">
                        <Icon size={17} />
                      </div>
                      <div className="mobile-item-text">
                        <strong>{item.label}</strong>
                        <span>{item.hint}</span>
                      </div>
                    </button>
                  );
                })}
              </div>

              <div className="mobile-drawer-actions">
                <button
                  type="button"
                  className={`nav-status-chip ${backendConnected ? 'connected' : 'cached'}`}
                  style={{ width: '100%', justifyContent: 'center', padding: '0.6rem 1rem' }}
                  onClick={() => {
                    onReconnect?.();
                    setMobileMenuOpen(false);
                  }}
                >
                  <span className={`status-dot-pulse ${backendConnected ? 'dot-online' : 'dot-offline'}`} />
                  <span>{backendConnected ? 'Live — Tap to Sync' : 'Offline — Tap to Reconnect'}</span>
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Floating Heavy Liquid Glass Mobile Bottom Pill */}
      <nav className="mobile-bottom-nav floating-liquid-dock hide-on-desktop" aria-label="Mobile Navigation">
        {navItems.map((item) => {
          const Icon = item.icon;
          return (
            <button
              key={item.id}
              type="button"
              className={`bottom-nav-item ${item.active ? 'active' : ''}`}
              aria-current={item.active ? 'page' : undefined}
              onClick={item.onClick}
            >
              <span className="bottom-nav-icon-wrap">
                <Icon size={18} strokeWidth={item.active ? 2.5 : 2} />
              </span>
              <span className="bottom-nav-label">{item.label}</span>
            </button>
          );
        })}
      </nav>
    </>
  );
};
