import {
  Complaint,
  ComplaintStatus,
  DashboardStats,
  EscalationLevel,
  EscalationLog,
  Officer,
  Priority,
  Resolution,
  ActivityLog,
  Role,
  User,
} from '../types/resolvex';

export interface WorkspacePayload {
  complaints: Complaint[];
  officers: Officer[];
  escalationLogs: EscalationLog[];
  resolutions: Resolution[];
  activityLogs: ActivityLog[];
  stats: DashboardStats;
  nextComplaintId: string;
}

class ApiClient {
  private token: string | null = null;

  public setToken(token: string | null) {
    this.token = token;
  }

  public getToken(): string | null {
    return this.token;
  }

  private async request<T>(url: string, options: RequestInit = {}): Promise<T> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...(options.headers as Record<string, string> | undefined),
    };
    if (this.token) {
      headers.Authorization = `Bearer ${this.token}`;
    }

    const res = await fetch(url, { ...options, headers });
    const data = await res.json().catch(() => ({}));
    if (!res.ok) {
      throw new Error(typeof data.error === 'string' ? data.error : `Request failed (${res.status})`);
    }
    return data as T;
  }

  public getAuthStatus() {
    return this.request<{ needsSetup: boolean }>('/api/auth/status');
  }

  public setupInitialWorkspace(payload: {
    username: string;
    fullName: string;
    email: string;
    password: string;
    createOfficer: boolean;
    officerUsername: string;
    officerPassword: string;
  }) {
    return this.request<{ token: string; user: User }>('/api/auth/setup', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  public login(username: string, password: string) {
    return this.request<{ token: string; user: User }>('/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ username, password }),
    });
  }

  public changePassword(currentPassword: string, newPassword: string) {
    return this.request<{ ok: boolean }>('/api/auth/change-password', {
      method: 'POST',
      body: JSON.stringify({ currentPassword, newPassword }),
    });
  }

  public createUserAccount(payload: {
    username: string;
    fullName: string;
    email: string;
    password: string;
    role: Role;
    officerId: number | null;
  }) {
    return this.request<{ user: User }>('/api/auth/users', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  public getWorkspace() {
    return this.request<WorkspacePayload>('/api/workspace');
  }

  public registerComplaint(payload: {
    customerName: string;
    customerContact: string;
    customerEmail: string;
    category: string;
    description: string;
    priority: Priority;
    escalationLevel: EscalationLevel;
    assignedOfficerId: number | null;
    submissionDate: string;
  }) {
    return this.request<{ complaint: Complaint; workspace: WorkspacePayload }>('/api/complaints', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  public updateComplaint(
    complaintId: string,
    payload: {
      customerName: string;
      customerContact: string;
      priority: Priority;
      escalationLevel: EscalationLevel;
      status: ComplaintStatus;
      assignedOfficerId: number | null;
      description: string;
    },
  ) {
    return this.request<{ workspace: WorkspacePayload }>(`/api/complaints/${encodeURIComponent(complaintId)}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  public deleteComplaint(complaintId: string) {
    return this.request<{ workspace: WorkspacePayload }>(`/api/complaints/${encodeURIComponent(complaintId)}`, {
      method: 'DELETE',
    });
  }

  public escalateComplaint(
    complaintId: string,
    payload: {
      toLevel: EscalationLevel;
      priority: Priority;
      assignedOfficerId: number | null;
      reason: string;
    },
  ) {
    return this.request<{ workspace: WorkspacePayload }>(
      `/api/complaints/${encodeURIComponent(complaintId)}/escalate`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  }

  public resolveComplaint(
    complaintId: string,
    payload: {
      officerId: number | null;
      rootCause: string;
      summary: string;
      satisfactionScore: number;
    },
  ) {
    return this.request<{ workspace: WorkspacePayload }>(
      `/api/complaints/${encodeURIComponent(complaintId)}/resolve`,
      {
        method: 'POST',
        body: JSON.stringify(payload),
      },
    );
  }

  public createOfficer(payload: {
    fullName: string;
    email: string;
    phone: string;
    department: string;
    specialization: string;
    maxEscalationLevel: EscalationLevel;
  }) {
    return this.request<{ workspace: WorkspacePayload }>('/api/officers', {
      method: 'POST',
      body: JSON.stringify(payload),
    });
  }

  public updateOfficer(
    id: number,
    payload: {
      fullName: string;
      email: string;
      phone: string;
      department: string;
      specialization: string;
      maxEscalationLevel: EscalationLevel;
    },
  ) {
    return this.request<{ workspace: WorkspacePayload }>(`/api/officers/${id}`, {
      method: 'PUT',
      body: JSON.stringify(payload),
    });
  }

  public toggleOfficer(id: number) {
    return this.request<{ workspace: WorkspacePayload }>(`/api/officers/${id}/toggle`, {
      method: 'PATCH',
    });
  }
}

export const api = new ApiClient();
