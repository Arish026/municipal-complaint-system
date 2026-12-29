import {
  Department,
  Staff,
  Citizen,
  Complaint,
  WorkOrder,
  DecisionAuditLog,
  WorkOrderStatus,
  SupervisorDecision,
} from '../types';

const API_BASE_URL = (
  process.env.NEXT_PUBLIC_API_BASE_URL ||
  process.env.NEXT_PUBLIC_API_URL ||
  (typeof window !== 'undefined' ? '/api' : 'http://127.0.0.1:8000/api')
).replace(/\/+$/, '');

const DEFAULT_TIMEOUT_MS = 4500;

export class ApiError extends Error {
  status?: number;
  isNetworkError: boolean;

  constructor(message: string, status?: number, isNetworkError: boolean = false) {
    super(message);
    this.name = 'ApiError';
    this.status = status;
    this.isNetworkError = isNetworkError;
  }
}

export function isNetworkOrServerError(err: unknown): boolean {
  if (err instanceof ApiError) {
    return err.isNetworkError || (err.status !== undefined && err.status >= 500);
  }
  return true;
}

const FRIENDLY_FIELD_LABELS: Record<string, string> = {
  citizenName: 'Full name',
  citizen_name: 'Full name',
  phone: 'Mobile number',
  citizen_phone: 'Mobile number',
  address: 'Address',
  location: 'Location',
  description: 'Description',
  category: 'Issue type',
  departmentId: 'Department',
  department_id: 'Department',
  staff_id: 'Technician',
  work_status: 'Status',
  action_taken: 'Notes',
};

function humanizeFieldErrors(errData: Record<string, unknown>): string {
  const entries = Object.entries(errData).filter(([k]) => k !== 'detail');
  if (entries.length === 0) return '';
  return entries
    .map(([key, val]) => {
      const label = FRIENDLY_FIELD_LABELS[key] || 'Details';
      const raw = Array.isArray(val) ? val.join(' ') : String(val);
      const cleaned = raw
        .replace(/E\.164/gi, '0300-1234567')
        .replace(/null|undefined|regex|serializer|field/gi, '')
        .replace(/\s+/g, ' ')
        .trim();
      return cleaned ? `${label}: ${cleaned}` : `${label} needs attention.`;
    })
    .slice(0, 2)
    .join(' ');
}

export function humanizeApiError(status?: number, fallback: string = 'Something went wrong. Please try again.'): string {
  if (!status) return fallback;
  if (status === 400 || status === 422) return 'Please check your details and try again.';
  if (status === 401 || status === 403) return 'You do not have permission to perform this action.';
  if (status === 404) return 'We could not find that record.';
  if (status === 408 || status === 504) return 'The request took too long. Please try again.';
  if (status === 429) return 'Too many requests right now. Please wait a moment and try again.';
  if (status >= 500) return 'Our service is temporarily unavailable. Please try again shortly.';
  return fallback;
}

function isLocalHostname(): boolean {
  if (typeof window === 'undefined') return false;
  const host = window.location.hostname;
  return host === 'localhost' || host === '127.0.0.1';
}

async function fetchWithTimeout(
  url: string,
  options: RequestInit = {},
  timeoutMs: number = DEFAULT_TIMEOUT_MS
): Promise<Response> {
  const tryFetch = async (targetUrl: string): Promise<Response> => {
    const controller = new AbortController();
    const timeoutId = setTimeout(() => controller.abort(), timeoutMs);
    try {
      const response = await fetch(targetUrl, {
        ...options,
        signal: controller.signal,
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
          ...(options.headers || {}),
        },
      });
      return response;
    } finally {
      clearTimeout(timeoutId);
    }
  };

  try {
    const res = await tryFetch(url);
    if (res.ok) return res;
    if (
      url.startsWith('/api') &&
      isLocalHostname() &&
      (res.status === 502 || res.status === 503 || res.status === 504)
    ) {
      const directUrl = url.replace('/api', 'http://127.0.0.1:8000/api');
      const directRes = await tryFetch(directUrl);
      if (directRes.ok) return directRes;
    }
    return res;
  } catch (err) {
    if (url.startsWith('/api') && isLocalHostname()) {
      try {
        const directUrl = url.replace('/api', 'http://127.0.0.1:8000/api');
        return await tryFetch(directUrl);
      } catch {
        // rethrow initial error
      }
    }
    throw err;
  }
}

export interface BackendHealthResponse {
  healthy: boolean;
  service?: string;
  version?: string;
  database?: string;
  timestamp?: string;
  counts?: {
    departments: number;
    complaints: number;
    staff: number;
  };
  latencyMs?: number;
  error?: string;
}

export async function checkBackendHealth(): Promise<BackendHealthResponse> {
  const start = performance.now();
  try {
    const res = await fetchWithTimeout(`${API_BASE_URL}/health/`, {}, 2500);
    const latencyMs = Math.round(performance.now() - start);
    if (!res.ok) {
      return { healthy: false, error: humanizeApiError(res.status), latencyMs };
    }
    const data = await res.json();
    return {
      healthy: data.status === 'healthy',
      service: data.service,
      version: data.version,
      database: data.database,
      timestamp: data.timestamp,
      counts: data.counts,
      latencyMs,
    };
  } catch (err: unknown) {
    const errorObj = err instanceof Error ? err : null;
    return {
      healthy: false,
      error:
        errorObj?.name === 'AbortError'
          ? 'Server is taking too long to respond.'
          : 'Could not reach the server right now.',
    };
  }
}

export async function apiGetDepartments(): Promise<Department[]> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/departments/`);
  if (!res.ok) throw new ApiError(humanizeApiError(res.status, 'Could not load agencies.'), res.status);
  return res.json();
}

export async function apiGetStaff(departmentId?: number): Promise<Staff[]> {
  const url = departmentId
    ? `${API_BASE_URL}/staff/?department_id=${departmentId}`
    : `${API_BASE_URL}/staff/`;
  const res = await fetchWithTimeout(url);
  if (!res.ok) throw new ApiError(humanizeApiError(res.status, 'Could not load staff list.'), res.status);
  return res.json();
}

export async function apiGetCitizens(): Promise<Citizen[]> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/citizens/`);
  if (!res.ok) throw new ApiError(humanizeApiError(res.status, 'Could not load resident records.'), res.status);
  return res.json();
}

export async function apiGetComplaints(filters?: {
  status?: string;
  departmentId?: number;
  phone?: string;
}): Promise<Complaint[]> {
  const params = new URLSearchParams();
  if (filters?.status) params.append('status', filters.status);
  if (filters?.departmentId) params.append('department_id', filters.departmentId.toString());
  if (filters?.phone) params.append('phone', filters.phone);

  const qs = params.toString() ? `?${params.toString()}` : '';
  const res = await fetchWithTimeout(`${API_BASE_URL}/complaints/${qs}`);
  if (!res.ok) throw new ApiError(humanizeApiError(res.status, 'Could not load complaints.'), res.status);
  return res.json();
}

export async function apiTrackComplaints(params: {
  id?: string | number;
  phone?: string;
}): Promise<Complaint[]> {
  const searchParams = new URLSearchParams();
  if (params.id) searchParams.append('id', params.id.toString());
  if (params.phone) searchParams.append('phone', params.phone.trim());

  const res = await fetchWithTimeout(
    `${API_BASE_URL}/complaints/track/?${searchParams.toString()}`
  );
  if (res.status === 404) return [];
  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    const msg =
      typeof errData.detail === 'string'
        ? errData.detail
        : humanizeApiError(res.status, 'Could not find matching tickets.');
    throw new ApiError(msg, res.status, false);
  }
  return res.json();
}

export async function apiRegisterComplaint(data: {
  citizenName: string;
  phone: string;
  address: string;
  departmentId: number;
  category: string;
  description: string;
  location: string;
}): Promise<Complaint> {
  const payload = {
    citizenName: data.citizenName.trim(),
    phone: data.phone.trim(),
    address: data.address.trim(),
    departmentId: data.departmentId,
    category: data.category.trim(),
    description: data.description.trim(),
    location: data.location.trim(),
  };

  const res = await fetchWithTimeout(`${API_BASE_URL}/complaints/`, {
    method: 'POST',
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    const friendly =
      (typeof errData.detail === 'string' && errData.detail) ||
      humanizeFieldErrors(errData) ||
      humanizeApiError(res.status, 'Could not submit your complaint right now.');
    throw new ApiError(friendly, res.status, false);
  }

  return res.json();
}

export async function apiAssignComplaint(
  complaintId: number,
  staffId: number,
  actionNotes?: string
): Promise<{ work_order: WorkOrder; complaint: Complaint }> {
  const res = await fetchWithTimeout(
    `${API_BASE_URL}/complaints/${complaintId}/assign/`,
    {
      method: 'POST',
      body: JSON.stringify({
        staff_id: staffId,
        action_notes: actionNotes || 'Dispatched to field crew.',
      }),
    }
  );

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    const friendly =
      (typeof errData.detail === 'string' && errData.detail) ||
      humanizeApiError(res.status, 'Could not assign this crew right now.');
    throw new ApiError(friendly, res.status, false);
  }

  return res.json();
}

export async function apiGetWorkOrders(filters?: {
  staffId?: number;
  workStatus?: string;
}): Promise<WorkOrder[]> {
  const params = new URLSearchParams();
  if (filters?.staffId) params.append('staff_id', filters.staffId.toString());
  if (filters?.workStatus) params.append('work_status', filters.workStatus);

  const qs = params.toString() ? `?${params.toString()}` : '';
  const res = await fetchWithTimeout(`${API_BASE_URL}/work-orders/${qs}`);
  if (!res.ok) throw new ApiError(humanizeApiError(res.status, 'Could not load work orders.'), res.status);
  return res.json();
}

export async function apiUpdateWorkOrderStatus(
  workOrderId: number,
  status: WorkOrderStatus,
  actionNotes?: string
): Promise<WorkOrder> {
  const payload: Record<string, unknown> = { work_status: status };
  if (actionNotes !== undefined) {
    payload.action_taken = actionNotes;
  }

  const res = await fetchWithTimeout(`${API_BASE_URL}/work-orders/${workOrderId}/`, {
    method: 'PATCH',
    body: JSON.stringify(payload),
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    const friendly =
      (typeof errData.detail === 'string' && errData.detail) ||
      humanizeApiError(res.status, 'Could not save this update.');
    throw new ApiError(friendly, res.status, false);
  }

  return res.json();
}

export async function apiGetAuditLogs(decision?: SupervisorDecision): Promise<DecisionAuditLog[]> {
  const url = decision
    ? `${API_BASE_URL}/agent/alerts/?decision=${decision}`
    : `${API_BASE_URL}/agent/alerts/`;
  const res = await fetchWithTimeout(url);
  if (!res.ok) throw new ApiError(humanizeApiError(res.status, 'Could not load alerts.'), res.status);
  return res.json();
}

export async function apiDecideAuditLog(
  auditId: number,
  decision: SupervisorDecision,
  staffId: number = 1
): Promise<DecisionAuditLog> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/agent/alerts/${auditId}/decide/`, {
    method: 'POST',
    body: JSON.stringify({ decision, staff_id: staffId }),
  });

  if (!res.ok) {
    const errData = await res.json().catch(() => ({}));
    const friendly =
      (typeof errData.detail === 'string' && errData.detail) ||
      humanizeApiError(res.status, 'Could not save your decision.');
    throw new ApiError(friendly, res.status, false);
  }

  return res.json();
}

export async function apiGetReports(): Promise<Record<string, unknown>> {
  const res = await fetchWithTimeout(`${API_BASE_URL}/reports/`);
  if (!res.ok) throw new ApiError(humanizeApiError(res.status, 'Could not load summary stats.'), res.status);
  return res.json();
}
