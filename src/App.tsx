import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  BarChart3,
  Bell,
  CheckCircle2,
  LayoutDashboard,
  ListChecks,
  LogOut,
  Menu,
  PlusCircle,
  Search,
  Settings,
  ShieldCheck,
  Users,
  X,
} from 'lucide-react';
import { ComplaintLinkedList } from './ds/ComplaintLinkedList';
import { api, WorkspacePayload } from './lib/api';
import { Complaint, User } from './types/resolvex';
import { LoginView } from './components/LoginView';
import { DashboardView } from './components/DashboardView';
import { RegisterComplaintView } from './components/RegisterComplaintView';
import { AllComplaintsView } from './components/AllComplaintsView';
import { EscalationCenterView } from './components/EscalationCenterView';
import { OfficersView } from './components/OfficersView';
import { ResolutionsView } from './components/ResolutionsView';
import { ReportsAnalyticsView } from './components/ReportsAnalyticsView';
import { SettingsView } from './components/SettingsView';

type NavKey =
  | 'DASHBOARD'
  | 'REGISTER'
  | 'ALL_COMPLAINTS'
  | 'ESCALATION'
  | 'OFFICERS'
  | 'RESOLUTIONS'
  | 'ANALYTICS'
  | 'SETTINGS';

const NAV_ITEMS: { key: NavKey; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { key: 'DASHBOARD', label: 'Dashboard', icon: LayoutDashboard },
  { key: 'REGISTER', label: 'Register Complaint', icon: PlusCircle },
  { key: 'ALL_COMPLAINTS', label: 'All Complaints', icon: ListChecks },
  { key: 'ESCALATION', label: 'Escalation Center', icon: AlertTriangle },
  { key: 'OFFICERS', label: 'Officers', icon: Users },
  { key: 'RESOLUTIONS', label: 'Resolutions', icon: CheckCircle2 },
  { key: 'ANALYTICS', label: 'Reports & Analytics', icon: BarChart3 },
  { key: 'SETTINGS', label: 'Settings', icon: Settings },
];

export default function App() {
  const [bootLoading, setBootLoading] = useState(true);
  const [needsSetup, setNeedsSetup] = useState(false);
  const [user, setUser] = useState<User | null>(null);
  const [workspace, setWorkspace] = useState<WorkspacePayload | null>(null);

  const [activeNav, setActiveNav] = useState<NavKey>('DASHBOARD');
  const [sidebarCollapsed, setSidebarCollapsed] = useState(false);
  const [globalSearch, setGlobalSearch] = useState('');
  const [escalateTargetId, setEscalateTargetId] = useState<string | null>(null);
  const [showNotifications, setShowNotifications] = useState(false);
  const [toast, setToast] = useState<{ msg: string; kind: 'success' | 'error' | 'info' } | null>(null);

  const notify = useCallback((msg: string, kind: 'success' | 'error' | 'info') => {
    setToast({ msg, kind });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(null), 3400);
    return () => clearTimeout(t);
  }, [toast]);

  useEffect(() => {
    let mounted = true;
    api
      .getAuthStatus()
      .then((res) => {
        if (mounted) {
          setNeedsSetup(res.needsSetup);
          setBootLoading(false);
        }
      })
      .catch(() => {
        if (mounted) setBootLoading(false);
      });
    return () => {
      mounted = false;
    };
  }, []);

  const loadWorkspace = useCallback(async () => {
    try {
      const data = await api.getWorkspace();
      setWorkspace(data);
    } catch (err) {
      notify(err instanceof Error ? err.message : 'Failed to load workspace.', 'error');
    }
  }, [notify]);

  const handleAuthenticated = async (token: string, authedUser: User) => {
    api.setToken(token);
    setUser(authedUser);
    setNeedsSetup(false);
    await loadWorkspace();
    notify(`Signed in as ${authedUser.fullName}`, 'success');
  };

  const handleLogout = () => {
    api.setToken(null);
    setUser(null);
    setWorkspace(null);
    setActiveNav('DASHBOARD');
    setShowNotifications(false);
  };

  // Build authoritative manual Singly Linked List from synced complaints
  const linkedList = useMemo(() => {
    if (!workspace) return new ComplaintLinkedList();
    return ComplaintLinkedList.fromRecords(workspace.complaints);
  }, [workspace]);

  const criticalAlerts = useMemo(() => linkedList.getCriticalActive(5).toArray(), [linkedList]);

  if (bootLoading) {
    return (
      <div className="min-h-screen bg-[#0B1120] text-[#94A3B8] flex items-center justify-center text-sm">
        Loading ResolveX...
      </div>
    );
  }

  if (!user) {
    return <LoginView needsSetup={needsSetup} onAuthenticated={handleAuthenticated} />;
  }

  const activeTitle = NAV_ITEMS.find((i) => i.key === activeNav)?.label ?? 'Dashboard';

  const handleSelectComplaintFromDashboard = (c: Complaint) => {
    setGlobalSearch(c.complaintId);
    setActiveNav('ALL_COMPLAINTS');
  };

  return (
    <div className="min-h-screen bg-[#0B1120] text-[#F8FAFC] flex">
      {/* Collapsible Left Sidebar */}
      <aside
        className={`bg-[#111827] border-r border-[#26354D] flex flex-col justify-between shrink-0 transition-all duration-200 ${
          sidebarCollapsed ? 'w-[72px]' : 'w-64'
        }`}
      >
        <div>
          {/* Brand Header */}
          <div className="h-16 px-4 border-b border-[#26354D] flex items-center justify-between gap-2">
            {!sidebarCollapsed && (
              <div className="flex items-center gap-2.5 min-w-0">
                <ShieldCheck className="w-6 h-6 text-[#3B82F6] shrink-0" />
                <span className="text-base font-bold tracking-tight whitespace-nowrap truncate">
                  ResolveX
                </span>
              </div>
            )}
            <button
              onClick={() => setSidebarCollapsed((c) => !c)}
              className="p-2 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#17243A] transition-colors cursor-pointer mx-auto sm:mx-0"
              aria-label="Toggle sidebar"
              title="Collapse / Expand Sidebar"
            >
              <Menu className="w-4 h-4" />
            </button>
          </div>

          {/* 8 Primary Nav Items */}
          <nav className="p-3 space-y-1">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeNav === item.key;
              return (
                <button
                  key={item.key}
                  onClick={() => {
                    setActiveNav(item.key);
                    setShowNotifications(false);
                  }}
                  title={item.label}
                  className={`w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    active
                      ? 'bg-[#3B82F6]/15 text-[#F8FAFC] border border-[#3B82F6]/40'
                      : 'text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#17243A] border border-transparent'
                  }`}
                >
                  <Icon className={`w-4 h-4 shrink-0 ${active ? 'text-[#3B82F6]' : ''}`} />
                  {!sidebarCollapsed && <span className="truncate">{item.label}</span>}
                </button>
              );
            })}
          </nav>
        </div>

        {/* 9. Logout */}
        <div className="p-3 border-t border-[#26354D]">
          <button
            onClick={handleLogout}
            title="Logout"
            className="w-full flex items-center gap-3 px-3 py-2.5 rounded-lg text-xs font-medium text-[#94A3B8] hover:text-[#EF4444] hover:bg-[#EF4444]/10 transition-colors whitespace-nowrap cursor-pointer"
          >
            <LogOut className="w-4 h-4 shrink-0" />
            {!sidebarCollapsed && <span>Logout</span>}
          </button>
        </div>
      </aside>

      {/* Main Content Shell */}
      <div className="flex-1 min-w-0 flex flex-col">
        {/* Top Bar */}
        <header className="h-16 bg-[#111827] border-b border-[#26354D] px-6 flex items-center justify-between gap-6 shrink-0 relative">
          <div className="min-w-0">
            <div className="text-[11px] text-[#94A3B8] whitespace-nowrap">
              ResolveX / {activeTitle}
            </div>
            <h1 className="text-base font-bold text-[#F8FAFC] truncate">{activeTitle}</h1>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            {/* Global Complaint Search */}
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setActiveNav('ALL_COMPLAINTS');
              }}
              className="relative hidden md:block w-64"
            >
              <Search className="w-3.5 h-3.5 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
              <input
                type="text"
                value={globalSearch}
                onChange={(e) => {
                  setGlobalSearch(e.target.value);
                  if (activeNav !== 'ALL_COMPLAINTS' && e.target.value.trim().length > 0) {
                    setActiveNav('ALL_COMPLAINTS');
                  }
                }}
                placeholder="Search complaints..."
                className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg pl-8 pr-3 py-1.5 text-xs text-[#F8FAFC] focus:outline-none focus:border-[#3B82F6]"
              />
            </form>

            {/* Notification Bell */}
            <div className="relative">
              <button
                onClick={() => setShowNotifications((s) => !s)}
                className="relative p-2 rounded-lg bg-[#17243A] hover:bg-[#1E2E4A] border border-[#26354D] text-[#F8FAFC] transition-colors cursor-pointer"
                aria-label="Critical complaint alerts"
              >
                <Bell className="w-4 h-4" />
                {criticalAlerts.length > 0 && (
                  <span className="absolute -top-1 -right-1 w-4 h-4 rounded-full bg-[#EF4444] text-[10px] font-mono font-bold text-white flex items-center justify-center">
                    {criticalAlerts.length}
                  </span>
                )}
              </button>

              {showNotifications && (
                <div className="absolute right-0 mt-2 w-80 bg-[#111827] border border-[#26354D] rounded-xl shadow-xl z-40 overflow-hidden">
                  <div className="px-4 py-3 border-b border-[#26354D] flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#F8FAFC]">
                      Critical &amp; Escalated Alerts
                    </span>
                    <button
                      onClick={() => setShowNotifications(false)}
                      className="text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                    >
                      <X className="w-3.5 h-3.5" />
                    </button>
                  </div>
                  <div className="divide-y divide-[#26354D] max-h-72 overflow-y-auto">
                    {criticalAlerts.length === 0 ? (
                      <div className="p-4 text-xs text-[#94A3B8]">
                        No active critical complaints.
                      </div>
                    ) : (
                      criticalAlerts.map((c) => (
                        <button
                          key={c.complaintId}
                          onClick={() => {
                            setEscalateTargetId(c.complaintId);
                            setActiveNav('ESCALATION');
                            setShowNotifications(false);
                          }}
                          className="w-full text-left px-4 py-3 hover:bg-[#17243A] transition-colors cursor-pointer"
                        >
                          <div className="flex items-center justify-between text-xs font-mono">
                            <span className="text-[#3B82F6] font-medium">{c.complaintId}</span>
                            <span className="text-[#EF4444]">{c.escalationLevel}</span>
                          </div>
                          <div className="text-xs text-[#F8FAFC] mt-0.5 truncate">
                            {c.customerName}
                          </div>
                        </button>
                      ))
                    )}
                  </div>
                </div>
              )}
            </div>

            {/* Logged-in User Profile */}
            <div className="hidden sm:flex items-center gap-2 text-xs text-[#94A3B8] border-l border-[#26354D] pl-4 whitespace-nowrap">
              <span className="text-[#F8FAFC] font-medium">{user.fullName}</span>
              <span aria-hidden="true">·</span>
              <span>{user.role === 'ADMIN' ? 'Administrator' : 'Officer'}</span>
            </div>
          </div>
        </header>

        {/* Active Module Viewport */}
        <main className="flex-1 p-6 overflow-y-auto">
          {!workspace ? (
            <div className="text-sm text-[#94A3B8]">Loading workspace data...</div>
          ) : (
            <>
              {activeNav === 'DASHBOARD' && (
                <DashboardView
                  stats={workspace.stats}
                  linkedList={linkedList}
                  activityLogs={workspace.activityLogs}
                  onNavigate={(tab) => setActiveNav(tab as NavKey)}
                  onRefresh={loadWorkspace}
                  onSelectComplaint={handleSelectComplaintFromDashboard}
                />
              )}

              {activeNav === 'REGISTER' && (
                <RegisterComplaintView
                  nextComplaintId={workspace.nextComplaintId}
                  officers={workspace.officers}
                  onCancel={() => setActiveNav('DASHBOARD')}
                  onSuccess={(updated, createdId) => {
                    setWorkspace(updated);
                    notify(
                      `Registered ${createdId} and inserted into Singly Linked List.`,
                      'success',
                    );
                    setActiveNav('ALL_COMPLAINTS');
                  }}
                />
              )}

              {activeNav === 'ALL_COMPLAINTS' && (
                <AllComplaintsView
                  linkedList={linkedList}
                  officers={workspace.officers}
                  isAdmin={user.role === 'ADMIN'}
                  searchQuery={globalSearch}
                  onSearchChange={setGlobalSearch}
                  onWorkspaceUpdated={setWorkspace}
                  onNotify={notify}
                  onJumpToEscalate={(id) => {
                    setEscalateTargetId(id);
                    setActiveNav('ESCALATION');
                  }}
                />
              )}

              {activeNav === 'ESCALATION' && (
                <EscalationCenterView
                  linkedList={linkedList}
                  officers={workspace.officers}
                  escalationLogs={workspace.escalationLogs}
                  initialSelectedId={escalateTargetId}
                  onWorkspaceUpdated={setWorkspace}
                  onNotify={notify}
                />
              )}

              {activeNav === 'OFFICERS' && (
                <OfficersView
                  officers={workspace.officers}
                  isAdmin={user.role === 'ADMIN'}
                  onWorkspaceUpdated={setWorkspace}
                  onNotify={notify}
                />
              )}

              {activeNav === 'RESOLUTIONS' && (
                <ResolutionsView
                  linkedList={linkedList}
                  officers={workspace.officers}
                  resolutions={workspace.resolutions}
                  onWorkspaceUpdated={setWorkspace}
                  onNotify={notify}
                />
              )}

              {activeNav === 'ANALYTICS' && (
                <ReportsAnalyticsView
                  stats={workspace.stats}
                  linkedList={linkedList}
                  onNotify={notify}
                />
              )}

              {activeNav === 'SETTINGS' && (
                <SettingsView
                  user={user}
                  linkedList={linkedList}
                  onRefreshWorkspace={loadWorkspace}
                  onNotify={notify}
                />
              )}
            </>
          )}
        </main>
      </div>

      {/* Floating Toast Notification */}
      {toast && (
        <div
          className={`fixed bottom-5 right-5 z-50 px-4 py-3 rounded-xl border bg-[#111827] text-xs font-medium shadow-xl flex items-center gap-3 ${
            toast.kind === 'success'
              ? 'border-[#10B981] text-[#10B981]'
              : toast.kind === 'error'
                ? 'border-[#EF4444] text-[#EF4444]'
                : 'border-[#3B82F6] text-[#3B82F6]'
          }`}
        >
          <span>{toast.msg}</span>
          <button
            onClick={() => setToast(null)}
            className="text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
          >
            <X className="w-3.5 h-3.5" />
          </button>
        </div>
      )}
    </div>
  );
}
