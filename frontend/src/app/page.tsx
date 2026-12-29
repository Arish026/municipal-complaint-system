'use client';

import React, { useState, useEffect, useMemo } from 'react';
import {
  Department,
  Staff,
  Complaint,
  WorkOrder,
  DecisionAuditLog,
  SystemStats,
  WorkOrderStatus,
  SupervisorDecision,
} from '../types';
import {
  INITIAL_DEPARTMENTS,
  INITIAL_STAFF,
  INITIAL_COMPLAINTS,
  INITIAL_WORK_ORDERS,
  INITIAL_AUDIT_LOGS,
} from '../lib/initialData';
import {
  getStoredComplaints,
  getStoredWorkOrders,
  calculateStats,
  loadInitialAppData,
  syncRegisterComplaint,
  syncUpdateWorkOrder,
  syncResolveAuditDecision,
  syncAssignComplaint,
} from '../lib/store';
import { Navbar, PortalTab } from '../components/Navbar';
import { CitizenPortal } from '../components/CitizenPortal';
import { StaffPortal } from '../components/StaffPortal';
import { AdminPortal } from '../components/AdminPortal';
import { TicketModal } from '../components/TicketModal';
import { Footer } from '../components/Footer';
import { ToastContainer, ToastItem } from '../components/Toast';

export default function Home() {
  const [activePortal, setActivePortal] = useState<PortalTab>('citizen');

  // Deterministic initial state for SSR/CSR parity (prevents hydration mismatches)
  const [departments, setDepartments] = useState<Department[]>(INITIAL_DEPARTMENTS);
  const [staffList, setStaffList] = useState<Staff[]>(INITIAL_STAFF);
  const [complaints, setComplaints] = useState<Complaint[]>(INITIAL_COMPLAINTS);
  const [workOrders, setWorkOrders] = useState<WorkOrder[]>(INITIAL_WORK_ORDERS);
  const [auditLogs, setAuditLogs] = useState<DecisionAuditLog[]>(INITIAL_AUDIT_LOGS);

  const [backendConnected, setBackendConnected] = useState<boolean>(false);

  const [recentTicket, setRecentTicket] = useState<Complaint | null>(null);
  const [trackedId, setTrackedId] = useState<number | null>(null);
  const [citizenTab, setCitizenTab] = useState<'submit' | 'track'>('submit');

  const [toasts, setToasts] = useState<ToastItem[]>([]);

  const addToast = (type: 'success' | 'error' | 'info', message: string, subMessage?: string) => {
    const id = Date.now().toString() + Math.random().toString(36).substring(2, 5);
    setToasts((prev) => [...prev.slice(-4), { id, type, message, subMessage }]);
  };

  const dismissToast = (id: string) => {
    setToasts((prev) => prev.filter((t) => t.id !== id));
  };

  const refreshData = async (notify: boolean = false) => {
    const res = await loadInitialAppData();
    setBackendConnected(res.connected);
    setDepartments(res.departments);
    setStaffList(res.staff);
    setComplaints(res.complaints);
    setWorkOrders(res.workOrders);
    setAuditLogs(res.auditLogs);

    if (notify) {
      if (res.connected) {
        addToast('success', 'All caught up', 'Showing the latest updates.');
      } else {
        addToast('info', 'Offline mode', 'Showing your saved copy until connection returns.');
      }
    }
  };

  useEffect(() => {
    let active = true;
    loadInitialAppData()
      .then((res) => {
        if (!active) return;
        setBackendConnected(res.connected);
        setDepartments(res.departments);
        setStaffList(res.staff);
        setComplaints(res.complaints);
        setWorkOrders(res.workOrders);
        setAuditLogs(res.auditLogs);
      })
      .catch(() => {
        // Keep deterministic initial data
      });
    return () => {
      active = false;
    };
  }, []);

  const stats: SystemStats = useMemo(() => calculateStats(complaints, workOrders, auditLogs), [complaints, workOrders, auditLogs]);

  const handleRegisterComplaint = async (data: {
    citizenName: string;
    phone: string;
    address: string;
    departmentId: number;
    category: string;
    description: string;
    location: string;
  }) => {
    try {
      const { complaint: newRecord, isLive } = await syncRegisterComplaint(data);
      setBackendConnected(isLive);
      setComplaints(getStoredComplaints());
      setRecentTicket(newRecord);
      addToast(
        'success',
        `Ticket CMP-${newRecord.complaint_id.toString().padStart(4, '0')} Created`,
        isLive
          ? `Routed to ${(newRecord.department_name || 'Municipal Agency').split('—')[0].trim()}.`
          : 'Saved locally until server reconnects.'
      );
    } catch (err) {
      addToast(
        'error',
        'Could not submit issue',
        err instanceof Error ? err.message : 'Please check your details and try again.'
      );
    }
  };

  const handleUpdateWorkOrder = async (
    workOrderId: number,
    status: WorkOrderStatus,
    actionNotes?: string
  ) => {
    try {
      const { isLive } = await syncUpdateWorkOrder(workOrderId, status, actionNotes);
      setBackendConnected(isLive);
      setWorkOrders(getStoredWorkOrders());
      setComplaints(getStoredComplaints());
      addToast(
        'success',
        `Work Order #${workOrderId} Updated`,
        `Status set to ${status}${isLive ? '' : ' (saved locally)'}.`
      );
    } catch (err) {
      addToast(
        'error',
        'Could not save update',
        err instanceof Error ? err.message : 'Please try again in a moment.'
      );
    }
  };

  const handleResolveDecision = async (auditId: number, decision: SupervisorDecision) => {
    try {
      const { auditLogs: updated, isLive } = await syncResolveAuditDecision(auditId, decision);
      setBackendConnected(isLive);
      setAuditLogs([...updated]);
      addToast('info', 'Decision Recorded', `Alert #${auditId} marked ${decision.toLowerCase()}.`);
    } catch (err) {
      addToast(
        'error',
        'Could not save decision',
        err instanceof Error ? err.message : 'Please try again in a moment.'
      );
    }
  };

  const handleAssignStaff = async (complaintId: number, staffId: number, notes?: string) => {
    try {
      const { newWorkOrder, isLive } = await syncAssignComplaint(complaintId, staffId, notes);
      setBackendConnected(isLive);
      setComplaints(getStoredComplaints());
      setWorkOrders(getStoredWorkOrders());
      addToast('success', `Assigned to ${newWorkOrder.staff_name || 'Field Officer'}`, 'Work order dispatched.');
    } catch (err) {
      addToast(
        'error',
        'Could not assign crew',
        err instanceof Error ? err.message : 'Please try again in a moment.'
      );
    }
  };

  const handleTrackComplaint = (complaintId: number) => {
    setActivePortal('citizen');
    setCitizenTab('track');
    setTrackedId(complaintId);
  };

  const handleNewComplaintClick = () => {
    setActivePortal('citizen');
    setCitizenTab('submit');
    setTrackedId(null);
    setTimeout(() => {
      document.getElementById('citizen-form-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const handleTrackClick = () => {
    setActivePortal('citizen');
    setCitizenTab('track');
    if (!trackedId && complaints.length > 0) {
      setTrackedId(complaints[0].complaint_id);
    }
    setTimeout(() => {
      document.getElementById('citizen-tracking-section')?.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }, 60);
  };

  const heroMeta =
    activePortal === 'citizen'
      ? citizenTab === 'track'
        ? {
            badge: 'Live Status',
            title: 'Track a Complaint',
            subtitle: 'Check real-time progress with your ticket code or mobile number.',
          }
        : {
            badge: 'Karachi Portal',
            title: 'Report an Issue',
            subtitle: 'Pin the spot, pick the agency, and get your tracking code.',
          }
      : activePortal === 'staff'
      ? {
          badge: 'Field Desk',
          title: 'Technician Jobs',
          subtitle: 'View assigned orders and update completion status.',
        }
      : {
          badge: 'Operations',
          title: 'Dispatch Center',
          subtitle: 'Assign crews and monitor response times.',
        };

  return (
    <div className="app-shell theme-liquid-glass">
      <ToastContainer toasts={toasts} onDismiss={dismissToast} />

      <Navbar
        activePortal={activePortal}
        setActivePortal={setActivePortal}
        citizenTab={citizenTab}
        setCitizenTab={setCitizenTab}
        backendConnected={backendConnected}
        onReconnect={() => refreshData(true)}
        onNewComplaintClick={handleNewComplaintClick}
        onTrackClick={handleTrackClick}
      />

      <main className="main-content">
        <section className="civic-hero-wrap">
          <div className="civic-hero-card glass-surface hero-split">
            <div className="hero-split-copy">
              <span className="hero-pill">{heroMeta.badge}</span>
              <h1 className="hero-split-title">{heroMeta.title}</h1>
              <p className="hero-split-sub">{heroMeta.subtitle}</p>
            </div>

            <div className="hero-stats-grid">
              <div className="hero-stat-chip">
                <span className="hero-stat-number">{stats.totalComplaints}</span>
                <span className="hero-stat-label">Complaints</span>
              </div>
              <div className="hero-stat-chip">
                <span className="hero-stat-number gold">{workOrders.length}</span>
                <span className="hero-stat-label">Work Orders</span>
              </div>
              <div className="hero-stat-chip">
                <span className="hero-stat-number">{departments.length}</span>
                <span className="hero-stat-label">Agencies</span>
              </div>
              <div className="hero-stat-chip">
                <span className="hero-stat-number gold">{staffList.length}</span>
                <span className="hero-stat-label">Field Staff</span>
              </div>
            </div>
          </div>
        </section>

        <div className="container portal-viewport-container">
          {activePortal === 'citizen' && (
            <CitizenPortal
              departments={departments}
              complaints={complaints}
              onSubmitComplaint={handleRegisterComplaint}
              trackedComplaintId={trackedId}
              onShowToast={addToast}
              activeTab={citizenTab}
              onTabChange={setCitizenTab}
            />
          )}

          {activePortal === 'staff' && (
            <StaffPortal
              staffList={staffList}
              workOrders={workOrders}
              complaints={complaints}
              onUpdateWorkOrder={handleUpdateWorkOrder}
            />
          )}

          {activePortal === 'admin' && (
            <AdminPortal
              stats={stats}
              departments={departments}
              complaints={complaints}
              staffList={staffList}
              workOrders={workOrders}
              auditLogs={auditLogs}
              onResolveDecision={handleResolveDecision}
              onAssignStaff={handleAssignStaff}
            />
          )}
        </div>
      </main>

      <Footer />

      <TicketModal
        complaint={recentTicket}
        onClose={() => setRecentTicket(null)}
        onTrack={handleTrackComplaint}
      />
    </div>
  );
}
