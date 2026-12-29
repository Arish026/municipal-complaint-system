'use client';

import {
  Department,
  Staff,
  Citizen,
  Complaint,
  WorkOrder,
  DecisionAuditLog,
  SystemStats,
  ComplaintStatus,
  WorkOrderStatus,
  SupervisorDecision,
} from '../types';
import {
  INITIAL_DEPARTMENTS,
  INITIAL_STAFF,
  INITIAL_CITIZENS,
  INITIAL_COMPLAINTS,
  INITIAL_WORK_ORDERS,
  INITIAL_AUDIT_LOGS,
} from './initialData';
import {
  checkBackendHealth,
  apiGetDepartments,
  apiGetStaff,
  apiGetCitizens,
  apiGetComplaints,
  apiGetWorkOrders,
  apiGetAuditLogs,
  apiRegisterComplaint,
  apiUpdateWorkOrderStatus,
  apiDecideAuditLog,
  apiAssignComplaint,
  BackendHealthResponse,
  isNetworkOrServerError,
} from './api';

const STORAGE_KEYS = {
  COMPLAINTS: 'mcms_complaints_khi_v2',
  WORK_ORDERS: 'mcms_work_orders_khi_v2',
  AUDIT_LOGS: 'mcms_audit_logs_khi_v2',
  CITIZENS: 'mcms_citizens_khi_v2',
  DEPARTMENTS: 'mcms_departments_khi_v2',
  STAFF: 'mcms_staff_khi_v2',
};

function safeReadArray<T>(key: string, fallback: T[]): T[] {
  if (typeof window === 'undefined') return fallback;
  try {
    const raw = localStorage.getItem(key);
    if (!raw) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) {
      localStorage.setItem(key, JSON.stringify(fallback));
      return fallback;
    }
    return parsed as T[];
  } catch {
    return fallback;
  }
}

export function clearLocalCache(): void {
  if (typeof window === 'undefined') return;
  Object.values(STORAGE_KEYS).forEach((key) => localStorage.removeItem(key));
}

export const getStoredDepartments = (): Department[] =>
  safeReadArray<Department>(STORAGE_KEYS.DEPARTMENTS, INITIAL_DEPARTMENTS);

export const getStoredStaff = (): Staff[] =>
  safeReadArray<Staff>(STORAGE_KEYS.STAFF, INITIAL_STAFF);

export const getStoredCitizens = (): Citizen[] =>
  safeReadArray<Citizen>(STORAGE_KEYS.CITIZENS, INITIAL_CITIZENS);

export const getStoredComplaints = (): Complaint[] =>
  safeReadArray<Complaint>(STORAGE_KEYS.COMPLAINTS, INITIAL_COMPLAINTS);

export const getStoredWorkOrders = (): WorkOrder[] =>
  safeReadArray<WorkOrder>(STORAGE_KEYS.WORK_ORDERS, INITIAL_WORK_ORDERS);

export const getStoredAuditLogs = (): DecisionAuditLog[] =>
  safeReadArray<DecisionAuditLog>(STORAGE_KEYS.AUDIT_LOGS, INITIAL_AUDIT_LOGS);

export const saveDepartments = (depts: Department[]) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.DEPARTMENTS, JSON.stringify(depts));
  }
};

export const saveStaff = (staff: Staff[]) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.STAFF, JSON.stringify(staff));
  }
};

export const saveCitizens = (citizens: Citizen[]) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.CITIZENS, JSON.stringify(citizens));
  }
};

export const saveComplaints = (complaints: Complaint[]) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.COMPLAINTS, JSON.stringify(complaints));
  }
};

export const saveWorkOrders = (orders: WorkOrder[]) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.WORK_ORDERS, JSON.stringify(orders));
  }
};

export const saveAuditLogs = (logs: DecisionAuditLog[]) => {
  if (typeof window !== 'undefined') {
    localStorage.setItem(STORAGE_KEYS.AUDIT_LOGS, JSON.stringify(logs));
  }
};

/**
 * Local Fallback: Register a complaint entirely in browser storage
 */
export const registerComplaint = (data: {
  citizenName: string;
  phone: string;
  address: string;
  departmentId: number;
  category: string;
  description: string;
  location: string;
}): Complaint => {
  const citizens = getStoredCitizens();
  let citizen = citizens.find((c) => c.phone.trim() === data.phone.trim());

  if (!citizen) {
    const newCitizenId = Math.max(...citizens.map((c) => c.citizen_id), 0) + 1;
    citizen = {
      citizen_id: newCitizenId,
      name: data.citizenName.trim(),
      phone: data.phone.trim(),
      address: data.address.trim(),
      created_at: new Date().toISOString(),
    };
    citizens.push(citizen);
    saveCitizens(citizens);
  }

  const depts = getStoredDepartments();
  const dept = depts.find((d) => d.department_id === data.departmentId);
  const complaints = getStoredComplaints();
  const newComplaintId = Math.max(...complaints.map((c) => c.complaint_id), 0) + 1;

  const newComplaint: Complaint = {
    complaint_id: newComplaintId,
    citizen_id: citizen.citizen_id,
    citizen_name: citizen.name,
    citizen_phone: citizen.phone,
    department_id: data.departmentId,
    department_name: dept?.department_name || 'General Municipal Services',
    complaint_date: new Date().toISOString(),
    category: data.category,
    description: data.description,
    location: data.location,
    status: 'Submitted',
  };

  const updatedComplaints = [newComplaint, ...complaints];
  saveComplaints(updatedComplaints);

  return newComplaint;
};

/**
 * Local Fallback: Update work order in browser storage
 */
export const updateWorkOrderStatus = (
  workOrderId: number,
  status: WorkOrderStatus,
  actionNotes?: string
): { updatedOrder: WorkOrder; updatedComplaint?: Complaint } => {
  const orders = getStoredWorkOrders();
  const complaints = getStoredComplaints();

  const orderIndex = orders.findIndex((o) => o.work_order_id === workOrderId);
  if (orderIndex === -1) {
    throw new Error('Work order not found');
  }

  const existingOrder = orders[orderIndex];
  const updatedOrder: WorkOrder = {
    ...existingOrder,
    work_status: status,
    action_taken: actionNotes || existingOrder.action_taken,
    completion_date: status === 'Completed' ? new Date().toISOString() : existingOrder.completion_date,
  };
  orders[orderIndex] = updatedOrder;
  saveWorkOrders(orders);

  // Synchronize Complaint Status with updated work order
  let updatedComplaint: Complaint | undefined;
  const complaintIndex = complaints.findIndex((c) => c.complaint_id === existingOrder.complaint_id);
  if (complaintIndex !== -1) {
    let syncedStatus: ComplaintStatus = complaints[complaintIndex].status;
    if (status === 'In Progress') syncedStatus = 'In Progress';
    if (status === 'Completed') syncedStatus = 'Resolved';

    complaints[complaintIndex] = {
      ...complaints[complaintIndex],
      status: syncedStatus,
    };
    updatedComplaint = complaints[complaintIndex];
    saveComplaints(complaints);
  }

  return { updatedOrder, updatedComplaint };
};

/**
 * Local Fallback: Resolve audit decision in browser storage
 */
export const resolveAuditDecision = (
  auditId: number,
  decision: SupervisorDecision
): DecisionAuditLog[] => {
  const logs = getStoredAuditLogs();
  const index = logs.findIndex((l) => l.audit_id === auditId);
  if (index !== -1) {
    logs[index] = {
      ...logs[index],
      supervisor_decision: decision,
      decided_by_staff_id: 1, // Logged in Supervisor
      decision_timestamp: new Date().toISOString(),
    };
    saveAuditLogs(logs);
  }
  return logs;
};

/**
 * Calculate KPI summary stats
 */
export const calculateStats = (
  complaints: Complaint[],
  workOrders: WorkOrder[],
  auditLogs: DecisionAuditLog[]
): SystemStats => {
  const totalComplaints = complaints.length;
  const pendingCount = complaints.filter(
    (c) => c.status === 'Submitted' || c.status === 'Categorized' || c.status === 'Assigned'
  ).length;
  const inProgressCount = complaints.filter((c) => c.status === 'In Progress').length;
  const resolvedCount = complaints.filter(
    (c) => c.status === 'Resolved' || c.status === 'Verified' || c.status === 'Closed'
  ).length;
  const overdueCount = auditLogs.filter(
    (a) => a.alert_type === 'Overdue Alert' && a.supervisor_decision === 'Pending'
  ).length;

  const completedDurations = workOrders
    .filter((w) => w.work_status === 'Completed' && w.completion_date && w.assigned_date)
    .map((w) => {
      const start = new Date(w.assigned_date).getTime();
      const end = new Date(w.completion_date as string).getTime();
      return Math.max(0, (end - start) / 3600000);
    })
    .filter((hrs) => Number.isFinite(hrs));

  const avgResolutionHours =
    completedDurations.length > 0
      ? Math.round((completedDurations.reduce((a, b) => a + b, 0) / completedDurations.length) * 10) / 10
      : 0;

  return {
    totalComplaints,
    pendingCount,
    inProgressCount,
    resolvedCount,
    overdueCount,
    avgResolutionHours,
  };
};

/**
 * Hybrid Sync: Loads all datasets from Django API if reachable, falling back to local storage.
 */
export async function loadInitialAppData(): Promise<{
  connected: boolean;
  health: BackendHealthResponse;
  departments: Department[];
  staff: Staff[];
  citizens: Citizen[];
  complaints: Complaint[];
  workOrders: WorkOrder[];
  auditLogs: DecisionAuditLog[];
}> {
  const health = await checkBackendHealth();

  if (health.healthy) {
    try {
      const [
        deptRes,
        staffRes,
        citRes,
        cmpRes,
        woRes,
        auditRes,
      ] = await Promise.allSettled([
        apiGetDepartments(),
        apiGetStaff(),
        apiGetCitizens(),
        apiGetComplaints(),
        apiGetWorkOrders(),
        apiGetAuditLogs(),
      ]);

      const departments =
        deptRes.status === 'fulfilled' ? deptRes.value : getStoredDepartments();
      const staff =
        staffRes.status === 'fulfilled' ? staffRes.value : getStoredStaff();
      const citizens =
        citRes.status === 'fulfilled' ? citRes.value : getStoredCitizens();
      const complaints =
        cmpRes.status === 'fulfilled' ? cmpRes.value : getStoredComplaints();
      const workOrders =
        woRes.status === 'fulfilled' ? woRes.value : getStoredWorkOrders();
      const auditLogs =
        auditRes.status === 'fulfilled' ? auditRes.value : getStoredAuditLogs();

      // Only persist datasets that succeeded from the live API
      if (deptRes.status === 'fulfilled' && Array.isArray(deptRes.value)) saveDepartments(deptRes.value);
      if (staffRes.status === 'fulfilled' && Array.isArray(staffRes.value)) saveStaff(staffRes.value);
      if (citRes.status === 'fulfilled' && Array.isArray(citRes.value)) saveCitizens(citRes.value);
      if (cmpRes.status === 'fulfilled' && Array.isArray(cmpRes.value)) saveComplaints(cmpRes.value);
      if (woRes.status === 'fulfilled' && Array.isArray(woRes.value)) saveWorkOrders(woRes.value);
      if (auditRes.status === 'fulfilled' && Array.isArray(auditRes.value)) saveAuditLogs(auditRes.value);

      return {
        connected: true,
        health,
        departments,
        staff,
        citizens,
        complaints,
        workOrders,
        auditLogs,
      };
    } catch {
      // Fall through to local cache on error
    }
  }

  return {
    connected: false,
    health,
    departments: getStoredDepartments(),
    staff: getStoredStaff(),
    citizens: getStoredCitizens(),
    complaints: getStoredComplaints(),
    workOrders: getStoredWorkOrders(),
    auditLogs: getStoredAuditLogs(),
  };
}

/**
 * Hybrid Sync: Register complaint via API or local fallback
 */
export async function syncRegisterComplaint(data: {
  citizenName: string;
  phone: string;
  address: string;
  departmentId: number;
  category: string;
  description: string;
  location: string;
}): Promise<{ complaint: Complaint; isLive: boolean }> {
  try {
    const liveComplaint = await apiRegisterComplaint(data);
    // Add to local cache and save
    const currentComplaints = getStoredComplaints();
    const updated = [
      liveComplaint,
      ...currentComplaints.filter((c) => c.complaint_id !== liveComplaint.complaint_id),
    ];
    saveComplaints(updated);
    return { complaint: liveComplaint, isLive: true };
  } catch (err) {
    if (!isNetworkOrServerError(err)) throw err;
    const local = registerComplaint(data);
    return { complaint: local, isLive: false };
  }
}

/**
 * Hybrid Sync: Update work order via API or local fallback
 */
export async function syncUpdateWorkOrder(
  workOrderId: number,
  status: WorkOrderStatus,
  actionNotes?: string
): Promise<{ updatedOrder: WorkOrder; isLive: boolean }> {
  try {
    const liveOrder = await apiUpdateWorkOrderStatus(workOrderId, status, actionNotes);
    const orders = getStoredWorkOrders();
    const updatedOrders = orders.map((o) =>
      o.work_order_id === workOrderId ? liveOrder : o
    );
    saveWorkOrders(updatedOrders);

    // Also update local complaint status immutably if present
    const complaints = getStoredComplaints();
    const updatedComplaints = complaints.map((c) => {
      if (c.complaint_id !== liveOrder.complaint_id) return c;
      if (status === 'In Progress') return { ...c, status: 'In Progress' as ComplaintStatus };
      if (status === 'Completed') return { ...c, status: 'Resolved' as ComplaintStatus };
      return c;
    });
    saveComplaints(updatedComplaints);

    return { updatedOrder: liveOrder, isLive: true };
  } catch (err) {
    if (!isNetworkOrServerError(err)) throw err;
    const { updatedOrder } = updateWorkOrderStatus(workOrderId, status, actionNotes);
    return { updatedOrder, isLive: false };
  }
}

/**
 * Hybrid Sync: Resolve audit alert via API or local fallback
 */
export async function syncResolveAuditDecision(
  auditId: number,
  decision: SupervisorDecision
): Promise<{ auditLogs: DecisionAuditLog[]; isLive: boolean }> {
  try {
    const updatedRecord = await apiDecideAuditLog(auditId, decision);
    const logs = getStoredAuditLogs();
    const updatedLogs = logs.map((l) => (l.audit_id === auditId ? updatedRecord : l));
    saveAuditLogs(updatedLogs);
    return { auditLogs: updatedLogs, isLive: true };
  } catch (err) {
    if (!isNetworkOrServerError(err)) throw err;
    const localLogs = resolveAuditDecision(auditId, decision);
    return { auditLogs: localLogs, isLive: false };
  }
}

/**
 * Local Fallback: Assign staff to complaint in browser storage
 */
export const assignComplaint = (
  complaintId: number,
  staffId: number,
  actionNotes?: string
): { updatedComplaint: Complaint; newWorkOrder: WorkOrder } => {
  const complaints = getStoredComplaints();
  const orders = getStoredWorkOrders();
  const staffList = getStoredStaff();

  const cIdx = complaints.findIndex((c) => c.complaint_id === complaintId);
  if (cIdx === -1) throw new Error('Complaint not found');

  const staff = staffList.find((s) => s.staff_id === staffId);
  const newWoId = Math.max(...orders.map((o) => o.work_order_id), 100) + 1;

  const newWorkOrder: WorkOrder = {
    work_order_id: newWoId,
    complaint_id: complaintId,
    staff_id: staffId,
    staff_name: staff?.name || 'Field Officer',
    staff_phone: staff?.phone,
    department_name: staff?.department_name,
    assigned_date: new Date().toISOString(),
    completion_date: null,
    work_status: 'Assigned',
    action_taken: actionNotes || 'Assigned via Multi-Factor Dispatch Engine',
  };

  orders.unshift(newWorkOrder);
  saveWorkOrders(orders);

  complaints[cIdx] = {
    ...complaints[cIdx],
    status: 'Assigned',
    work_order: newWorkOrder,
  };
  saveComplaints(complaints);

  return { updatedComplaint: complaints[cIdx], newWorkOrder };
};

/**
 * Hybrid Sync: Multi-Factor Dispatch Assignment via Django API or local fallback
 */
export async function syncAssignComplaint(
  complaintId: number,
  staffId: number,
  actionNotes?: string
): Promise<{ updatedComplaint: Complaint; newWorkOrder: WorkOrder; isLive: boolean }> {
  try {
    const res = await apiAssignComplaint(complaintId, staffId, actionNotes);
    const complaints = getStoredComplaints();
    const orders = getStoredWorkOrders();

    const updatedComplaints = complaints.map((c) =>
      c.complaint_id === complaintId ? res.complaint : c
    );
    const updatedOrders = [
      res.work_order,
      ...orders.filter((o) => o.work_order_id !== res.work_order.work_order_id),
    ];

    saveComplaints(updatedComplaints);
    saveWorkOrders(updatedOrders);

    return { updatedComplaint: res.complaint, newWorkOrder: res.work_order, isLive: true };
  } catch (err) {
    if (!isNetworkOrServerError(err)) throw err;
    const local = assignComplaint(complaintId, staffId, actionNotes);
    return { ...local, isLive: false };
  }
}
