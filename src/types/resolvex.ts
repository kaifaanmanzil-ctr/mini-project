export type Role = 'ADMIN' | 'OFFICER';

export type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';

export type ComplaintStatus = 'OPEN' | 'IN_PROGRESS' | 'ESCALATED' | 'RESOLVED' | 'CLOSED';

export type EscalationLevel = 'LEVEL_1' | 'LEVEL_2' | 'LEVEL_3' | 'LEVEL_4';

export interface User {
  id: number;
  username: string;
  fullName: string;
  email: string;
  role: Role;
  officerId: number | null;
  active: boolean;
  createdAt: string;
}

export interface Officer {
  id: number;
  officerCode: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  specialization: string;
  maxEscalationLevel: EscalationLevel;
  active: boolean;
  activeAssignedCount: number;
  resolvedCount: number;
}

export interface Complaint {
  complaintId: string;
  customerName: string;
  customerContact: string;
  customerEmail: string;
  category: string;
  description: string;
  priority: Priority;
  escalationLevel: EscalationLevel;
  status: ComplaintStatus;
  assignedOfficerId: number | null;
  assignedOfficerName: string;
  submissionDate: string;
  slaDueDate: string;
  updatedAt: string;
}

export interface EscalationLog {
  id: number;
  complaintId: string;
  fromLevel: EscalationLevel;
  toLevel: EscalationLevel;
  escalatedBy: string;
  assignedOfficerId: number | null;
  assignedOfficerName: string;
  reason: string;
  escalatedAt: string;
}

export interface Resolution {
  id: number;
  complaintId: string;
  customerName: string;
  resolvedByOfficerId: number | null;
  resolvedByName: string;
  rootCause: string;
  resolutionSummary: string;
  satisfactionScore: number;
  resolvedAt: string;
}

export interface ActivityLog {
  id: number;
  actorName: string;
  actionType: string;
  targetId: string;
  details: string;
  createdAt: string;
}

export interface DashboardStats {
  totalComplaints: number;
  pendingComplaints: number;
  resolvedComplaints: number;
  escalatedComplaints: number;
  criticalComplaints: number;
  avgSatisfaction: number;
  avgResolutionHours: number;
}

export const PRIORITY_META: Record<Priority, { label: string; weight: number; color: string; slaHours: number }> = {
  LOW: { label: 'Low', weight: 1, color: '#94A3B8', slaHours: 72 },
  MEDIUM: { label: 'Medium', weight: 2, color: '#3B82F6', slaHours: 48 },
  HIGH: { label: 'High', weight: 3, color: '#F59E0B', slaHours: 24 },
  CRITICAL: { label: 'Critical', weight: 4, color: '#EF4444', slaHours: 8 },
};

export const STATUS_META: Record<ComplaintStatus, { label: string; color: string }> = {
  OPEN: { label: 'Open', color: '#3B82F6' },
  IN_PROGRESS: { label: 'In Progress', color: '#F59E0B' },
  ESCALATED: { label: 'Escalated', color: '#EF4444' },
  RESOLVED: { label: 'Resolved', color: '#10B981' },
  CLOSED: { label: 'Closed', color: '#94A3B8' },
};

export const ESCALATION_META: Record<EscalationLevel, { label: string; shortLabel: string; rank: number; color: string; next: EscalationLevel }> = {
  LEVEL_1: { label: 'L1 - Frontline Support', shortLabel: 'L1 Support', rank: 1, color: '#3B82F6', next: 'LEVEL_2' },
  LEVEL_2: { label: 'L2 - Senior Specialist', shortLabel: 'L2 Specialist', rank: 2, color: '#8B5CF6', next: 'LEVEL_3' },
  LEVEL_3: { label: 'L3 - Escalation Manager', shortLabel: 'L3 Manager', rank: 3, color: '#F59E0B', next: 'LEVEL_4' },
  LEVEL_4: { label: 'L4 - Executive Critical', shortLabel: 'L4 Executive', rank: 4, color: '#EF4444', next: 'LEVEL_4' },
};

export const COMPLAINT_CATEGORIES = [
  'Service Outage',
  'Billing & Refund',
  'Technical Bug',
  'Security & Access',
  'Delivery Delay',
  'Account Management',
  'Data & Privacy',
];

export const ROOT_CAUSE_OPTIONS = [
  'Software / System Defect',
  'Carrier Routing Exception',
  'Billing Processing Error',
  'RBAC Policy Misconfiguration',
  'Third-Party Vendor Outage',
  'Customer Onboarding Gap',
];
