import 'dotenv/config';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import express, { NextFunction, Request, Response } from 'express';
import { createServer as createViteServer } from 'vite';

type Role = 'ADMIN' | 'OFFICER';
type Priority = 'LOW' | 'MEDIUM' | 'HIGH' | 'CRITICAL';
type ComplaintStatus = 'OPEN' | 'IN_PROGRESS' | 'ESCALATED' | 'RESOLVED' | 'CLOSED';
type EscalationLevel = 'LEVEL_1' | 'LEVEL_2' | 'LEVEL_3' | 'LEVEL_4';

interface StoredUser {
  id: number;
  username: string;
  fullName: string;
  email: string;
  passwordHash: string;
  role: Role;
  officerId: number | null;
  active: boolean;
  createdAt: string;
}

interface StoredOfficer {
  id: number;
  officerCode: string;
  fullName: string;
  email: string;
  phone: string;
  department: string;
  specialization: string;
  maxEscalationLevel: EscalationLevel;
  active: boolean;
}

interface StoredComplaint {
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
  submissionDate: string;
  slaDueDate: string;
  updatedAt: string;
}

interface StoredEscalationLog {
  id: number;
  complaintId: string;
  fromLevel: EscalationLevel;
  toLevel: EscalationLevel;
  escalatedBy: string;
  assignedOfficerId: number | null;
  reason: string;
  escalatedAt: string;
}

interface StoredResolution {
  id: number;
  complaintId: string;
  resolvedByOfficerId: number | null;
  resolvedByName: string;
  rootCause: string;
  resolutionSummary: string;
  satisfactionScore: number;
  resolvedAt: string;
}

interface StoredActivityLog {
  id: number;
  actorName: string;
  actionType: string;
  targetId: string;
  details: string;
  createdAt: string;
}

interface StoreData {
  users: StoredUser[];
  officers: StoredOfficer[];
  complaints: StoredComplaint[];
  escalationLogs: StoredEscalationLog[];
  resolutions: StoredResolution[];
  activityLogs: StoredActivityLog[];
}

const DATA_DIR = path.resolve(process.cwd(), 'data');
const DB_FILE = path.join(DATA_DIR, 'resolvex-db.json');
const TOKEN_SECRET = process.env.SESSION_SECRET || crypto.randomBytes(32).toString('hex');

const SLA_HOURS: Record<Priority, number> = {
  LOW: 72,
  MEDIUM: 48,
  HIGH: 24,
  CRITICAL: 8,
};

function hoursAgo(hours: number): string {
  return new Date(Date.now() - hours * 3600_000).toISOString();
}

function hoursFromNow(hours: number): string {
  return new Date(Date.now() + hours * 3600_000).toISOString();
}

function createInitialStore(): StoreData {
  return {
    users: [],
    officers: [
      {
        id: 1,
        officerCode: 'OFF-101',
        fullName: 'Aarav Sharma',
        email: 'aarav.sharma@resolvex.io',
        phone: '+1-555-0141',
        department: 'Technical Support',
        specialization: 'Cloud & API Outages',
        maxEscalationLevel: 'LEVEL_3',
        active: true,
      },
      {
        id: 2,
        officerCode: 'OFF-102',
        fullName: 'Maya Lin',
        email: 'maya.lin@resolvex.io',
        phone: '+1-555-0142',
        department: 'Billing & Finance',
        specialization: 'Payment Disputes & Refunds',
        maxEscalationLevel: 'LEVEL_2',
        active: true,
      },
      {
        id: 3,
        officerCode: 'OFF-103',
        fullName: 'Daniel Vance',
        email: 'daniel.vance@resolvex.io',
        phone: '+1-555-0143',
        department: 'Trust & Security',
        specialization: 'Account Recovery & Fraud',
        maxEscalationLevel: 'LEVEL_4',
        active: true,
      },
      {
        id: 4,
        officerCode: 'OFF-104',
        fullName: 'Priya Nair',
        email: 'priya.nair@resolvex.io',
        phone: '+1-555-0144',
        department: 'Enterprise Care',
        specialization: 'SLA Compliance & Key Accounts',
        maxEscalationLevel: 'LEVEL_4',
        active: true,
      },
      {
        id: 5,
        officerCode: 'OFF-105',
        fullName: 'Lucas Bennett',
        email: 'lucas.bennett@resolvex.io',
        phone: '+1-555-0145',
        department: 'Logistics & Delivery',
        specialization: 'Order Fulfillment & Shipping',
        maxEscalationLevel: 'LEVEL_2',
        active: true,
      },
    ],
    complaints: [
      {
        complaintId: 'CMP-2026-0001',
        customerName: 'Meridian Retail Corp',
        customerContact: '+1-415-890-2210',
        customerEmail: 'ops@meridianretail.com',
        category: 'Service Outage',
        description: 'Production checkout webhook returning HTTP 503 for EU region merchants since 08:15 UTC.',
        priority: 'CRITICAL',
        escalationLevel: 'LEVEL_4',
        status: 'ESCALATED',
        assignedOfficerId: 3,
        submissionDate: hoursAgo(6),
        slaDueDate: hoursFromNow(2),
        updatedAt: hoursAgo(3),
      },
      {
        complaintId: 'CMP-2026-0002',
        customerName: 'Elena Rostova',
        customerContact: '+1-212-644-8912',
        customerEmail: 'elena.r@vanguard.co',
        category: 'Billing & Refund',
        description: 'Duplicate annual enterprise subscription charge of $2,400 appeared on corporate Visa ending 4419.',
        priority: 'HIGH',
        escalationLevel: 'LEVEL_2',
        status: 'IN_PROGRESS',
        assignedOfficerId: 2,
        submissionDate: hoursAgo(18),
        slaDueDate: hoursFromNow(6),
        updatedAt: hoursAgo(4),
      },
      {
        complaintId: 'CMP-2026-0003',
        customerName: 'Apex Healthcare Systems',
        customerContact: '+1-312-774-0193',
        customerEmail: 'it-desk@apexhealth.org',
        category: 'Security & Access',
        description: 'SSO SAML metadata certificate rotation locked out 45 clinical staff accounts.',
        priority: 'CRITICAL',
        escalationLevel: 'LEVEL_3',
        status: 'ESCALATED',
        assignedOfficerId: 4,
        submissionDate: hoursAgo(12),
        slaDueDate: hoursFromNow(4),
        updatedAt: hoursAgo(5),
      },
      {
        complaintId: 'CMP-2026-0004',
        customerName: 'Kiran Deshmukh',
        customerContact: '+1-650-409-7731',
        customerEmail: 'kiran.d@finbridge.io',
        category: 'Technical Bug',
        description: 'CSV export module truncates UTF-8 international customer names on Windows client.',
        priority: 'MEDIUM',
        escalationLevel: 'LEVEL_1',
        status: 'OPEN',
        assignedOfficerId: 1,
        submissionDate: hoursAgo(36),
        slaDueDate: hoursFromNow(12),
        updatedAt: hoursAgo(36),
      },
      {
        complaintId: 'CMP-2026-0005',
        customerName: 'Northstar Logistics',
        customerContact: '+1-206-551-9980',
        customerEmail: 'dispatch@northstar.net',
        category: 'Delivery Delay',
        description: 'Priority hardware replacement kit delayed in regional customs hub beyond 72h SLA.',
        priority: 'HIGH',
        escalationLevel: 'LEVEL_2',
        status: 'RESOLVED',
        assignedOfficerId: 5,
        submissionDate: hoursAgo(96),
        slaDueDate: hoursAgo(48),
        updatedAt: hoursAgo(70),
      },
      {
        complaintId: 'CMP-2026-0006',
        customerName: 'Sophia Chen',
        customerContact: '+1-408-332-4189',
        customerEmail: 'sophia@lumina.design',
        category: 'Account Management',
        description: 'Role permission downgrade prevented team lead from approving pending invoices.',
        priority: 'LOW',
        escalationLevel: 'LEVEL_1',
        status: 'RESOLVED',
        assignedOfficerId: 1,
        submissionDate: hoursAgo(120),
        slaDueDate: hoursAgo(72),
        updatedAt: hoursAgo(96),
      },
      {
        complaintId: 'CMP-2026-0007',
        customerName: 'Orion Financial Group',
        customerContact: '+1-646-912-3044',
        customerEmail: 'compliance@orionfg.com',
        category: 'Data & Privacy',
        description: 'Audit log export missing timezone offset metadata required for quarterly SOC2 audit.',
        priority: 'HIGH',
        escalationLevel: 'LEVEL_3',
        status: 'ESCALATED',
        assignedOfficerId: 3,
        submissionDate: hoursAgo(26),
        slaDueDate: hoursFromNow(5),
        updatedAt: hoursAgo(16),
      },
      {
        complaintId: 'CMP-2026-0008',
        customerName: 'Marcus Sterling',
        customerContact: '+1-512-887-1029',
        customerEmail: 'msterling@cloudcraft.dev',
        category: 'Billing & Refund',
        description: 'Promotional partner discount code was not applied to February seat expansion.',
        priority: 'LOW',
        escalationLevel: 'LEVEL_1',
        status: 'OPEN',
        assignedOfficerId: 2,
        submissionDate: hoursAgo(10),
        slaDueDate: hoursFromNow(62),
        updatedAt: hoursAgo(10),
      },
    ],
    escalationLogs: [
      {
        id: 1,
        complaintId: 'CMP-2026-0001',
        fromLevel: 'LEVEL_1',
        toLevel: 'LEVEL_3',
        escalatedBy: 'Aarav Sharma',
        assignedOfficerId: 1,
        reason: 'Confirmed regional gateway outage affecting multiple checkout nodes.',
        escalatedAt: hoursAgo(5),
      },
      {
        id: 2,
        complaintId: 'CMP-2026-0001',
        fromLevel: 'LEVEL_3',
        toLevel: 'LEVEL_4',
        escalatedBy: 'Priya Nair',
        assignedOfficerId: 3,
        reason: 'Enterprise SLA breach imminent; escalated to Executive Critical response.',
        escalatedAt: hoursAgo(3),
      },
      {
        id: 3,
        complaintId: 'CMP-2026-0003',
        fromLevel: 'LEVEL_1',
        toLevel: 'LEVEL_3',
        escalatedBy: 'Aarav Sharma',
        assignedOfficerId: 4,
        reason: 'Clinical operations impacted; requires Enterprise Care & Identity engineering.',
        escalatedAt: hoursAgo(10),
      },
      {
        id: 4,
        complaintId: 'CMP-2026-0007',
        fromLevel: 'LEVEL_2',
        toLevel: 'LEVEL_3',
        escalatedBy: 'Maya Lin',
        assignedOfficerId: 3,
        reason: 'Regulatory compliance deadline within 48 hours.',
        escalatedAt: hoursAgo(16),
      },
    ],
    resolutions: [
      {
        id: 1,
        complaintId: 'CMP-2026-0005',
        resolvedByOfficerId: 5,
        resolvedByName: 'Lucas Bennett',
        rootCause: 'Carrier Routing Exception',
        resolutionSummary: 'Rerouted priority replacement via overnight air courier and credited freight surcharge.',
        satisfactionScore: 5,
        resolvedAt: hoursAgo(70),
      },
      {
        id: 2,
        complaintId: 'CMP-2026-0006',
        resolvedByOfficerId: 1,
        resolvedByName: 'Aarav Sharma',
        rootCause: 'RBAC Policy Misconfiguration',
        resolutionSummary: 'Restored Finance Approver role binding and verified invoice approval workflow with customer.',
        satisfactionScore: 5,
        resolvedAt: hoursAgo(96),
      },
    ],
    activityLogs: [
      {
        id: 1,
        actorName: 'System',
        actionType: 'INIT',
        targetId: 'RESOLVEX',
        details: 'Initialized ResolveX enterprise workspace with sample tickets.',
        createdAt: hoursAgo(120),
      },
      {
        id: 2,
        actorName: 'Lucas Bennett',
        actionType: 'RESOLVED',
        targetId: 'CMP-2026-0005',
        details: 'Resolved priority hardware shipment delay with overnight courier.',
        createdAt: hoursAgo(70),
      },
      {
        id: 3,
        actorName: 'Priya Nair',
        actionType: 'ESCALATED',
        targetId: 'CMP-2026-0001',
        details: 'Escalated Meridian Retail Corp outage to LEVEL_4 Executive Critical.',
        createdAt: hoursAgo(3),
      },
    ],
  };
}

function loadStore(): StoreData {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  if (!fs.existsSync(DB_FILE)) {
    const initial = createInitialStore();
    saveStore(initial);
    return initial;
  }
  try {
    const raw = fs.readFileSync(DB_FILE, 'utf-8');
    return JSON.parse(raw) as StoreData;
  } catch {
    const initial = createInitialStore();
    saveStore(initial);
    return initial;
  }
}

function saveStore(store: StoreData): void {
  if (!fs.existsSync(DATA_DIR)) {
    fs.mkdirSync(DATA_DIR, { recursive: true });
  }
  const tmpFile = `${DB_FILE}.tmp`;
  fs.writeFileSync(tmpFile, JSON.stringify(store, null, 2), 'utf-8');
  fs.renameSync(tmpFile, DB_FILE);
}

function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derived}`;
}

function verifyPassword(password: string, stored: string): boolean {
  const parts = stored.split(':');
  if (parts.length !== 2) return false;
  const [salt, hexHash] = parts;
  const derived = crypto.scryptSync(password, salt, 64);
  const expected = Buffer.from(hexHash, 'hex');
  if (derived.length !== expected.length) return false;
  return crypto.timingSafeEqual(derived, expected);
}

function signToken(user: StoredUser): string {
  const payload = Buffer.from(
    JSON.stringify({
      uid: user.id,
      role: user.role,
      exp: Date.now() + 12 * 3600_000,
    }),
  ).toString('base64url');
  const sig = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  return `${payload}.${sig}`;
}

function verifyToken(token: string): { uid: number; role: Role } | null {
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [payload, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', TOKEN_SECRET).update(payload).digest('base64url');
  const a = Buffer.from(sig);
  const b = Buffer.from(expectedSig);
  if (a.length !== b.length || !crypto.timingSafeEqual(a, b)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(payload, 'base64url').toString('utf-8')) as {
      uid: number;
      role: Role;
      exp: number;
    };
    if (decoded.exp < Date.now()) return null;
    return { uid: decoded.uid, role: decoded.role };
  } catch {
    return null;
  }
}

function sanitizeUser(u: StoredUser) {
  return {
    id: u.id,
    username: u.username,
    fullName: u.fullName,
    email: u.email,
    role: u.role,
    officerId: u.officerId,
    active: u.active,
    createdAt: u.createdAt,
  };
}

function addActivity(store: StoreData, actorName: string, actionType: string, targetId: string, details: string) {
  const nextId = store.activityLogs.reduce((max, a) => Math.max(max, a.id), 0) + 1;
  store.activityLogs.unshift({
    id: nextId,
    actorName,
    actionType,
    targetId,
    details: details.slice(0, 240),
    createdAt: new Date().toISOString(),
  });
  if (store.activityLogs.length > 60) {
    store.activityLogs.length = 60;
  }
}

function generateNextComplaintId(store: StoreData): string {
  const year = new Date().getFullYear();
  const prefix = `CMP-${year}-`;
  let maxNum = 0;
  for (const c of store.complaints) {
    if (c.complaintId.startsWith(prefix)) {
      const n = Number.parseInt(c.complaintId.slice(prefix.length), 10);
      if (!Number.isNaN(n) && n > maxNum) maxNum = n;
    }
  }
  return `${prefix}${String(maxNum + 1).padStart(4, '0')}`;
}

function buildWorkspacePayload(store: StoreData) {
  const officerById = new Map<number, StoredOfficer>();
  for (const o of store.officers) {
    officerById.set(o.id, o);
  }

  const complaints = store.complaints
    .map((c) => ({
      ...c,
      assignedOfficerName: c.assignedOfficerId
        ? officerById.get(c.assignedOfficerId)?.fullName ?? 'Unassigned'
        : 'Unassigned',
    }))
    .sort((a, b) => new Date(b.submissionDate).getTime() - new Date(a.submissionDate).getTime());

  const officers = store.officers.map((o) => {
    let activeAssignedCount = 0;
    let resolvedCount = 0;
    for (const c of store.complaints) {
      if (c.assignedOfficerId === o.id) {
        if (c.status === 'RESOLVED' || c.status === 'CLOSED') resolvedCount++;
        else activeAssignedCount++;
      }
    }
    return { ...o, activeAssignedCount, resolvedCount };
  });

  const escalationLogs = [...store.escalationLogs]
    .sort((a, b) => new Date(b.escalatedAt).getTime() - new Date(a.escalatedAt).getTime())
    .map((log) => ({
      ...log,
      assignedOfficerName: log.assignedOfficerId
        ? officerById.get(log.assignedOfficerId)?.fullName ?? 'Unassigned'
        : 'Unassigned',
    }));

  const complaintById = new Map<string, StoredComplaint>();
  for (const c of store.complaints) {
    complaintById.set(c.complaintId, c);
  }

  const resolutions = [...store.resolutions]
    .sort((a, b) => new Date(b.resolvedAt).getTime() - new Date(a.resolvedAt).getTime())
    .map((r) => ({
      ...r,
      customerName: complaintById.get(r.complaintId)?.customerName ?? 'Customer',
    }));

  const totalComplaints = store.complaints.length;
  const pendingComplaints = store.complaints.filter((c) => c.status === 'OPEN' || c.status === 'IN_PROGRESS').length;
  const resolvedComplaints = store.complaints.filter((c) => c.status === 'RESOLVED' || c.status === 'CLOSED').length;
  const escalatedComplaints = store.complaints.filter((c) => c.status === 'ESCALATED').length;
  const criticalComplaints = store.complaints.filter(
    (c) => c.priority === 'CRITICAL' && c.status !== 'RESOLVED' && c.status !== 'CLOSED',
  ).length;

  const avgSatisfaction =
    store.resolutions.length === 0
      ? 0
      : store.resolutions.reduce((sum, r) => sum + r.satisfactionScore, 0) / store.resolutions.length;

  let totalHours = 0;
  let countedResolutions = 0;
  for (const r of store.resolutions) {
    const comp = complaintById.get(r.complaintId);
    if (comp) {
      const diffHours = Math.max(
        0.5,
        (new Date(r.resolvedAt).getTime() - new Date(comp.submissionDate).getTime()) / 3600_000,
      );
      totalHours += diffHours;
      countedResolutions++;
    }
  }
  const avgResolutionHours = countedResolutions === 0 ? 0 : totalHours / countedResolutions;

  return {
    complaints,
    officers,
    escalationLogs,
    resolutions,
    activityLogs: store.activityLogs.slice(0, 20),
    stats: {
      totalComplaints,
      pendingComplaints,
      resolvedComplaints,
      escalatedComplaints,
      criticalComplaints,
      avgSatisfaction,
      avgResolutionHours,
    },
    nextComplaintId: generateNextComplaintId(store),
  };
}

interface AuthedRequest extends Request {
  authUser?: StoredUser;
}

const VALID_PRIORITIES = new Set<Priority>(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL']);
const VALID_STATUSES = new Set<ComplaintStatus>(['OPEN', 'IN_PROGRESS', 'ESCALATED', 'RESOLVED', 'CLOSED']);
const VALID_LEVELS = new Set<EscalationLevel>(['LEVEL_1', 'LEVEL_2', 'LEVEL_3', 'LEVEL_4']);
const EMAIL_REGEX = /^[A-Za-z0-9+_.-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}$/;

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  const requireAuth = (req: AuthedRequest, res: Response, next: NextFunction) => {
    const header = req.headers.authorization;
    if (!header || !header.startsWith('Bearer ')) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    const token = header.slice(7).trim();
    const verified = verifyToken(token);
    if (!verified) {
      return res.status(401).json({ error: 'Session expired or invalid. Please sign in again.' });
    }
    const store = loadStore();
    const user = store.users.find((u) => u.id === verified.uid && u.active);
    if (!user) {
      return res.status(401).json({ error: 'User account not found or disabled.' });
    }
    req.authUser = user;
    next();
  };

  const requireAdmin = (req: AuthedRequest, res: Response, next: NextFunction) => {
    if (!req.authUser || req.authUser.role !== 'ADMIN') {
      return res.status(403).json({ error: 'Administrator privileges required.' });
    }
    next();
  };

  // Auth status
  app.get('/api/auth/status', (_req, res) => {
    const store = loadStore();
    res.json({ needsSetup: store.users.length === 0 });
  });

  // First-run atomic Admin & optional Officer setup
  app.post('/api/auth/setup', (req, res) => {
    const store = loadStore();
    if (store.users.length > 0) {
      return res.status(409).json({ error: 'Workspace accounts are already initialized.' });
    }

    const { username, fullName, email, password, createOfficer, officerUsername, officerPassword } = req.body ?? {};
    if (typeof username !== 'string' || username.trim().length < 3) {
      return res.status(400).json({ error: 'Admin username must be at least 3 characters.' });
    }
    if (typeof fullName !== 'string' || fullName.trim().length < 2) {
      return res.status(400).json({ error: 'Admin full name is required.' });
    }
    if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({ error: 'Valid admin email is required.' });
    }
    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'Admin password must be at least 6 characters.' });
    }

    const adminUser: StoredUser = {
      id: 1,
      username: username.trim(),
      fullName: fullName.trim(),
      email: email.trim(),
      passwordHash: hashPassword(password),
      role: 'ADMIN',
      officerId: null,
      active: true,
      createdAt: new Date().toISOString(),
    };
    store.users.push(adminUser);

    if (createOfficer) {
      if (typeof officerUsername !== 'string' || officerUsername.trim().length < 3) {
        return res.status(400).json({ error: 'Officer username must be at least 3 characters.' });
      }
      if (typeof officerPassword !== 'string' || officerPassword.length < 6) {
        return res.status(400).json({ error: 'Officer password must be at least 6 characters.' });
      }
      if (officerUsername.trim().toLowerCase() === adminUser.username.toLowerCase()) {
        return res.status(400).json({ error: 'Officer username must differ from Admin username.' });
      }
      store.users.push({
        id: 2,
        username: officerUsername.trim(),
        fullName: 'Aarav Sharma',
        email: 'aarav.sharma@resolvex.io',
        passwordHash: hashPassword(officerPassword),
        role: 'OFFICER',
        officerId: 1,
        active: true,
        createdAt: new Date().toISOString(),
      });
    }

    addActivity(store, adminUser.fullName, 'SETUP', adminUser.username, 'Claimed initial ResolveX Administrator account.');
    saveStore(store);

    const token = signToken(adminUser);
    res.status(201).json({ token, user: sanitizeUser(adminUser) });
  });

  // Login
  app.post('/api/auth/login', (req, res) => {
    const { username, password } = req.body ?? {};
    if (typeof username !== 'string' || typeof password !== 'string' || !username.trim() || !password) {
      return res.status(400).json({ error: 'Username and password are required.' });
    }
    const store = loadStore();
    const user = store.users.find((u) => u.username.toLowerCase() === username.trim().toLowerCase());
    if (!user || !user.active || !verifyPassword(password, user.passwordHash)) {
      return res.status(401).json({ error: 'Invalid username or password, or account disabled.' });
    }

    addActivity(store, user.fullName, 'LOGIN', user.username, `Signed in as ${user.role}`);
    saveStore(store);

    const token = signToken(user);
    res.json({ token, user: sanitizeUser(user) });
  });

  app.get('/api/auth/me', requireAuth, (req: AuthedRequest, res) => {
    res.json({ user: sanitizeUser(req.authUser!) });
  });

  app.post('/api/auth/change-password', requireAuth, (req: AuthedRequest, res) => {
    const { currentPassword, newPassword } = req.body ?? {};
    if (typeof currentPassword !== 'string' || typeof newPassword !== 'string' || newPassword.length < 6) {
      return res.status(400).json({ error: 'New password must be at least 6 characters.' });
    }
    const store = loadStore();
    const user = store.users.find((u) => u.id === req.authUser!.id);
    if (!user || !verifyPassword(currentPassword, user.passwordHash)) {
      return res.status(401).json({ error: 'Current password is incorrect.' });
    }
    user.passwordHash = hashPassword(newPassword);
    addActivity(store, user.fullName, 'SECURITY', user.username, 'Updated account password.');
    saveStore(store);
    res.json({ ok: true });
  });

  app.post('/api/auth/users', requireAuth, requireAdmin, (req: AuthedRequest, res) => {
    const { username, fullName, email, password, role, officerId } = req.body ?? {};
    if (typeof username !== 'string' || username.trim().length < 3) {
      return res.status(400).json({ error: 'Username must be at least 3 characters.' });
    }
    if (typeof fullName !== 'string' || fullName.trim().length < 2) {
      return res.status(400).json({ error: 'Full name is required.' });
    }
    if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({ error: 'Valid email is required.' });
    }
    if (typeof password !== 'string' || password.length < 6) {
      return res.status(400).json({ error: 'Password must be at least 6 characters.' });
    }
    if (role !== 'ADMIN' && role !== 'OFFICER') {
      return res.status(400).json({ error: 'Role must be ADMIN or OFFICER.' });
    }

    const store = loadStore();
    if (store.users.some((u) => u.username.toLowerCase() === username.trim().toLowerCase())) {
      return res.status(409).json({ error: `Username '${username.trim()}' is already taken.` });
    }

    const nextId = store.users.reduce((max, u) => Math.max(max, u.id), 0) + 1;
    const created: StoredUser = {
      id: nextId,
      username: username.trim(),
      fullName: fullName.trim(),
      email: email.trim(),
      passwordHash: hashPassword(password),
      role,
      officerId: typeof officerId === 'number' ? officerId : null,
      active: true,
      createdAt: new Date().toISOString(),
    };
    store.users.push(created);
    addActivity(store, req.authUser!.fullName, 'USER_CREATED', created.username, `Provisioned ${role} login for ${created.fullName}`);
    saveStore(store);
    res.status(201).json({ user: sanitizeUser(created) });
  });

  // Full workspace snapshot
  app.get('/api/workspace', requireAuth, (_req, res) => {
    const store = loadStore();
    res.json(buildWorkspacePayload(store));
  });

  // Register Complaint
  app.post('/api/complaints', requireAuth, (req: AuthedRequest, res) => {
    const {
      customerName,
      customerContact,
      customerEmail,
      category,
      description,
      priority,
      escalationLevel,
      assignedOfficerId,
      submissionDate,
    } = req.body ?? {};

    if (typeof customerName !== 'string' || customerName.trim().length < 2) {
      return res.status(400).json({ error: 'Customer name is required.' });
    }
    if (typeof customerContact !== 'string' || customerContact.trim().length < 7) {
      return res.status(400).json({ error: 'Valid customer contact phone or email is required.' });
    }
    if (customerEmail && (typeof customerEmail !== 'string' || !EMAIL_REGEX.test(customerEmail.trim()))) {
      return res.status(400).json({ error: 'Customer email format is invalid.' });
    }
    if (typeof category !== 'string' || !category.trim()) {
      return res.status(400).json({ error: 'Complaint category is required.' });
    }
    if (typeof description !== 'string' || description.trim().length < 10) {
      return res.status(400).json({ error: 'Complaint description must be at least 10 characters.' });
    }
    if (!VALID_PRIORITIES.has(priority)) {
      return res.status(400).json({ error: 'Invalid priority.' });
    }
    if (!VALID_LEVELS.has(escalationLevel)) {
      return res.status(400).json({ error: 'Invalid escalation level.' });
    }

    const store = loadStore();
    const complaintId = generateNextComplaintId(store);
    const subIso = submissionDate && !Number.isNaN(Date.parse(submissionDate))
      ? new Date(submissionDate).toISOString()
      : new Date().toISOString();
    const slaDueIso = new Date(Date.parse(subIso) + SLA_HOURS[priority as Priority] * 3600_000).toISOString();

    const officerIdNum = typeof assignedOfficerId === 'number' ? assignedOfficerId : null;
    const status: ComplaintStatus =
      escalationLevel === 'LEVEL_3' || escalationLevel === 'LEVEL_4' ? 'ESCALATED' : 'OPEN';

    const complaint: StoredComplaint = {
      complaintId,
      customerName: customerName.trim(),
      customerContact: customerContact.trim(),
      customerEmail: typeof customerEmail === 'string' ? customerEmail.trim() : '',
      category: category.trim(),
      description: description.trim(),
      priority,
      escalationLevel,
      status,
      assignedOfficerId: officerIdNum,
      submissionDate: subIso,
      slaDueDate: slaDueIso,
      updatedAt: new Date().toISOString(),
    };

    store.complaints.unshift(complaint);
    addActivity(
      store,
      req.authUser!.fullName,
      'REGISTERED',
      complaintId,
      `Registered ${priority} complaint for ${complaint.customerName}`,
    );
    saveStore(store);

    res.status(201).json({ complaint, workspace: buildWorkspacePayload(store) });
  });

  // Update Complaint
  app.put('/api/complaints/:id', requireAuth, (req: AuthedRequest, res) => {
    const store = loadStore();
    const target = store.complaints.find((c) => c.complaintId === req.params.id);
    if (!target) {
      return res.status(404).json({ error: 'Complaint not found.' });
    }

    const { customerName, customerContact, priority, escalationLevel, status, assignedOfficerId, description } =
      req.body ?? {};
    if (typeof customerName !== 'string' || customerName.trim().length < 2) {
      return res.status(400).json({ error: 'Customer name is required.' });
    }
    if (typeof customerContact !== 'string' || customerContact.trim().length < 7) {
      return res.status(400).json({ error: 'Valid customer contact is required.' });
    }
    if (!VALID_PRIORITIES.has(priority) || !VALID_LEVELS.has(escalationLevel) || !VALID_STATUSES.has(status)) {
      return res.status(400).json({ error: 'Invalid priority, escalation level, or status.' });
    }

    target.customerName = customerName.trim();
    target.customerContact = customerContact.trim();
    target.priority = priority;
    target.escalationLevel = escalationLevel;
    target.status = status;
    target.assignedOfficerId = typeof assignedOfficerId === 'number' ? assignedOfficerId : null;
    if (typeof description === 'string' && description.trim().length >= 5) {
      target.description = description.trim();
    }
    target.updatedAt = new Date().toISOString();

    addActivity(store, req.authUser!.fullName, 'UPDATED', target.complaintId, `Updated status to ${status} (${priority})`);
    saveStore(store);

    res.json({ workspace: buildWorkspacePayload(store) });
  });

  // Delete Complaint (Admin only)
  app.delete('/api/complaints/:id', requireAuth, requireAdmin, (req: AuthedRequest, res) => {
    const store = loadStore();
    const idx = store.complaints.findIndex((c) => c.complaintId === req.params.id);
    if (idx === -1) {
      return res.status(404).json({ error: 'Complaint not found.' });
    }
    const [removed] = store.complaints.splice(idx, 1);
    store.escalationLogs = store.escalationLogs.filter((l) => l.complaintId !== removed.complaintId);
    store.resolutions = store.resolutions.filter((r) => r.complaintId !== removed.complaintId);
    addActivity(store, req.authUser!.fullName, 'DELETED', removed.complaintId, `Removed complaint record for ${removed.customerName}`);
    saveStore(store);
    res.json({ workspace: buildWorkspacePayload(store) });
  });

  // Escalate Complaint
  app.post('/api/complaints/:id/escalate', requireAuth, (req: AuthedRequest, res) => {
    const store = loadStore();
    const target = store.complaints.find((c) => c.complaintId === req.params.id);
    if (!target) {
      return res.status(404).json({ error: 'Complaint not found.' });
    }

    const { toLevel, priority, assignedOfficerId, reason } = req.body ?? {};
    if (!VALID_LEVELS.has(toLevel) || !VALID_PRIORITIES.has(priority)) {
      return res.status(400).json({ error: 'Valid target escalation level and priority are required.' });
    }
    if (typeof reason !== 'string' || reason.trim().length < 8) {
      return res.status(400).json({ error: 'Escalation justification must be at least 8 characters.' });
    }

    const fromLevel = target.escalationLevel;
    const nextOfficerId = typeof assignedOfficerId === 'number' ? assignedOfficerId : target.assignedOfficerId;

    target.escalationLevel = toLevel;
    target.priority = priority;
    target.status = 'ESCALATED';
    target.assignedOfficerId = nextOfficerId;
    target.updatedAt = new Date().toISOString();

    const nextLogId = store.escalationLogs.reduce((m, l) => Math.max(m, l.id), 0) + 1;
    store.escalationLogs.unshift({
      id: nextLogId,
      complaintId: target.complaintId,
      fromLevel,
      toLevel,
      escalatedBy: req.authUser!.fullName,
      assignedOfficerId: nextOfficerId,
      reason: reason.trim(),
      escalatedAt: new Date().toISOString(),
    });

    addActivity(
      store,
      req.authUser!.fullName,
      'ESCALATED',
      target.complaintId,
      `Escalated from ${fromLevel} to ${toLevel}`,
    );
    saveStore(store);

    res.json({ workspace: buildWorkspacePayload(store) });
  });

  // Resolve Complaint
  app.post('/api/complaints/:id/resolve', requireAuth, (req: AuthedRequest, res) => {
    const store = loadStore();
    const target = store.complaints.find((c) => c.complaintId === req.params.id);
    if (!target) {
      return res.status(404).json({ error: 'Complaint not found.' });
    }

    const { officerId, rootCause, summary, satisfactionScore } = req.body ?? {};
    if (typeof rootCause !== 'string' || !rootCause.trim()) {
      return res.status(400).json({ error: 'Root cause classification is required.' });
    }
    if (typeof summary !== 'string' || summary.trim().length < 10) {
      return res.status(400).json({ error: 'Resolution summary must be at least 10 characters.' });
    }
    const score = Number(satisfactionScore);
    if (!Number.isInteger(score) || score < 1 || score > 5) {
      return res.status(400).json({ error: 'Customer satisfaction score must be between 1 and 5.' });
    }

    const resolvingOfficer =
      typeof officerId === 'number'
        ? store.officers.find((o) => o.id === officerId)
        : target.assignedOfficerId
          ? store.officers.find((o) => o.id === target.assignedOfficerId)
          : undefined;

    const resolverName = resolvingOfficer?.fullName ?? req.authUser!.fullName;
    const existingRes = store.resolutions.find((r) => r.complaintId === target.complaintId);
    const nowIso = new Date().toISOString();

    if (existingRes) {
      existingRes.resolvedByOfficerId = resolvingOfficer?.id ?? null;
      existingRes.resolvedByName = resolverName;
      existingRes.rootCause = rootCause.trim();
      existingRes.resolutionSummary = summary.trim();
      existingRes.satisfactionScore = score;
      existingRes.resolvedAt = nowIso;
    } else {
      const nextResId = store.resolutions.reduce((m, r) => Math.max(m, r.id), 0) + 1;
      store.resolutions.unshift({
        id: nextResId,
        complaintId: target.complaintId,
        resolvedByOfficerId: resolvingOfficer?.id ?? null,
        resolvedByName: resolverName,
        rootCause: rootCause.trim(),
        resolutionSummary: summary.trim(),
        satisfactionScore: score,
        resolvedAt: nowIso,
      });
    }

    target.status = 'RESOLVED';
    target.updatedAt = nowIso;

    addActivity(
      store,
      resolverName,
      'RESOLVED',
      target.complaintId,
      `Resolved complaint (${rootCause.trim()}) with CSAT ${score}/5`,
    );
    saveStore(store);

    res.json({ workspace: buildWorkspacePayload(store) });
  });

  // Officer Management (Admin-only mutations)
  app.post('/api/officers', requireAuth, requireAdmin, (req: AuthedRequest, res) => {
    const { fullName, email, phone, department, specialization, maxEscalationLevel } = req.body ?? {};
    if (typeof fullName !== 'string' || fullName.trim().length < 2) {
      return res.status(400).json({ error: 'Officer full name is required.' });
    }
    if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({ error: 'Valid officer email is required.' });
    }
    if (typeof phone !== 'string' || phone.trim().length < 7) {
      return res.status(400).json({ error: 'Valid officer phone number is required.' });
    }
    if (typeof department !== 'string' || !department.trim() || typeof specialization !== 'string' || !specialization.trim()) {
      return res.status(400).json({ error: 'Department and specialization are required.' });
    }
    if (!VALID_LEVELS.has(maxEscalationLevel)) {
      return res.status(400).json({ error: 'Valid max escalation tier is required.' });
    }

    const store = loadStore();
    if (store.officers.some((o) => o.email.toLowerCase() === email.trim().toLowerCase())) {
      return res.status(409).json({ error: 'An officer with that email already exists.' });
    }

    const nextId = store.officers.reduce((m, o) => Math.max(m, o.id), 0) + 1;
    const code = `OFF-${100 + nextId}`;
    store.officers.push({
      id: nextId,
      officerCode: code,
      fullName: fullName.trim(),
      email: email.trim(),
      phone: phone.trim(),
      department: department.trim(),
      specialization: specialization.trim(),
      maxEscalationLevel,
      active: true,
    });
    addActivity(store, req.authUser!.fullName, 'OFFICER_ADDED', code, `Added officer ${fullName.trim()} (${department.trim()})`);
    saveStore(store);

    res.status(201).json({ workspace: buildWorkspacePayload(store) });
  });

  app.put('/api/officers/:id', requireAuth, requireAdmin, (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const store = loadStore();
    const officer = store.officers.find((o) => o.id === id);
    if (!officer) {
      return res.status(404).json({ error: 'Officer not found.' });
    }

    const { fullName, email, phone, department, specialization, maxEscalationLevel } = req.body ?? {};
    if (typeof fullName !== 'string' || fullName.trim().length < 2) {
      return res.status(400).json({ error: 'Full name is required.' });
    }
    if (typeof email !== 'string' || !EMAIL_REGEX.test(email.trim())) {
      return res.status(400).json({ error: 'Valid email is required.' });
    }
    if (!VALID_LEVELS.has(maxEscalationLevel)) {
      return res.status(400).json({ error: 'Invalid max escalation level.' });
    }

    officer.fullName = fullName.trim();
    officer.email = email.trim();
    officer.phone = typeof phone === 'string' ? phone.trim() : officer.phone;
    officer.department = typeof department === 'string' ? department.trim() : officer.department;
    officer.specialization = typeof specialization === 'string' ? specialization.trim() : officer.specialization;
    officer.maxEscalationLevel = maxEscalationLevel;

    addActivity(store, req.authUser!.fullName, 'OFFICER_UPDATED', officer.officerCode, `Updated profile for ${officer.fullName}`);
    saveStore(store);
    res.json({ workspace: buildWorkspacePayload(store) });
  });

  app.patch('/api/officers/:id/toggle', requireAuth, requireAdmin, (req: AuthedRequest, res) => {
    const id = Number(req.params.id);
    const store = loadStore();
    const officer = store.officers.find((o) => o.id === id);
    if (!officer) {
      return res.status(404).json({ error: 'Officer not found.' });
    }
    officer.active = !officer.active;
    addActivity(
      store,
      req.authUser!.fullName,
      'OFFICER_STATUS',
      officer.officerCode,
      `${officer.active ? 'Activated' : 'Deactivated'} ${officer.fullName}`,
    );
    saveStore(store);
    res.json({ workspace: buildWorkspacePayload(store) });
  });

  // Vite middleware or production static assets
  if (process.env.NODE_ENV === 'production') {
    const distDir = path.resolve(process.cwd(), 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.join(distDir, 'index.html'));
    });
  } else {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  }

  const PORT = 3000;
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`ResolveX server listening on http://0.0.0.0:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start ResolveX server:', err);
  process.exit(1);
});
