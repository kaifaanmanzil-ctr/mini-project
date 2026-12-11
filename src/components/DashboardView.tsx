import React from 'react';
import {
  ActivityLog,
  Complaint,
  DashboardStats,
  ESCALATION_META,
  EscalationLevel,
  STATUS_META,
  ComplaintStatus,
} from '../types/resolvex';
import { ComplaintLinkedList } from '../ds/ComplaintLinkedList';
import { DonutChart, HorizontalBarChart } from './Charts';
import { EscalationText, PriorityText, StatusText } from './StatusIndicator';
import { Plus, RefreshCw } from 'lucide-react';

export function DashboardView({
  stats,
  linkedList,
  activityLogs,
  onNavigate,
  onRefresh,
  onSelectComplaint,
}: {
  stats: DashboardStats;
  linkedList: ComplaintLinkedList;
  activityLogs: ActivityLog[];
  onNavigate: (tab: string) => void;
  onRefresh: () => void;
  onSelectComplaint: (c: Complaint) => void;
}) {
  const allComplaints = linkedList.toArray();
  const recentComplaints = linkedList.take(6).toArray();
  const criticalQueue = linkedList.getCriticalActive(5).toArray();

  const statusOrder: ComplaintStatus[] = ['OPEN', 'IN_PROGRESS', 'ESCALATED', 'RESOLVED', 'CLOSED'];
  const statusData = statusOrder.map((st) => ({
    label: STATUS_META[st].label,
    value: allComplaints.filter((c) => c.status === st).length,
    color: STATUS_META[st].color,
  }));

  const levelOrder: EscalationLevel[] = ['LEVEL_1', 'LEVEL_2', 'LEVEL_3', 'LEVEL_4'];
  const escalationData = levelOrder.map((lvl) => ({
    label: ESCALATION_META[lvl].label,
    value: allComplaints.filter((c) => c.escalationLevel === lvl).length,
    color: ESCALATION_META[lvl].color,
  }));

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    return Number.isNaN(d.getTime())
      ? ''
      : d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="space-y-6">
      {/* Action Header */}
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <p className="text-sm text-[#94A3B8]">
            Live operational overview · {linkedList.size()} nodes in Singly Linked List
          </p>
        </div>
        <div className="flex items-center gap-3 shrink-0">
          <button
            onClick={onRefresh}
            className="inline-flex items-center gap-2 px-3.5 py-2 rounded-lg bg-[#17243A] hover:bg-[#1E2E4A] border border-[#26354D] text-xs font-medium text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Refresh</span>
          </button>
          <button
            onClick={() => onNavigate('REGISTER')}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Register Complaint</span>
          </button>
        </div>
      </div>

      {/* 4 Dynamic KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-5">
        <KpiCard
          title="Total Complaints"
          value={String(stats.totalComplaints)}
          meta={`Avg CSAT ${stats.avgSatisfaction.toFixed(1)} / 5.0`}
          accent="#3B82F6"
        />
        <KpiCard
          title="Pending Complaints"
          value={String(stats.pendingComplaints)}
          meta="Open & in-progress queue"
          accent="#F59E0B"
        />
        <KpiCard
          title="Resolved Complaints"
          value={String(stats.resolvedComplaints)}
          meta={`Avg resolution ${stats.avgResolutionHours.toFixed(1)}h`}
          accent="#10B981"
        />
        <KpiCard
          title="Escalated Complaints"
          value={String(stats.escalatedComplaints)}
          meta={`${stats.criticalComplaints} critical active`}
          accent="#EF4444"
        />
      </div>

      {/* Charts Row */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <DonutChart
          title="Complaint Status Distribution"
          subtitle="Live ticket breakdown across workflow stages"
          data={statusData}
        />
        <HorizontalBarChart
          title="Escalation Level Distribution"
          subtitle="Ticket volume across L1 through L4 tiers"
          data={escalationData}
        />
      </div>

      {/* Bottom Workspace Grid */}
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-5">
        {/* Recent Complaints Table */}
        <div className="xl:col-span-2 bg-[#17243A] border border-[#26354D] rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-[#26354D] flex items-center justify-between">
            <h3 className="text-sm font-semibold text-[#F8FAFC]">Recent Complaints</h3>
            <button
              onClick={() => onNavigate('ALL_COMPLAINTS')}
              className="text-xs font-medium text-[#3B82F6] hover:underline whitespace-nowrap shrink-0 cursor-pointer"
            >
              View all complaints
            </button>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="bg-[#111827] border-b border-[#26354D] text-[11px] font-medium text-[#94A3B8]">
                  <th className="py-2.5 px-4">Complaint ID</th>
                  <th className="py-2.5 px-4">Customer</th>
                  <th className="py-2.5 px-4">Priority</th>
                  <th className="py-2.5 px-4">Tier</th>
                  <th className="py-2.5 px-4">Status</th>
                  <th className="py-2.5 px-4">Assigned Officer</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#26354D] text-xs">
                {recentComplaints.length === 0 ? (
                  <tr>
                    <td colSpan={6} className="py-8 text-center text-[#94A3B8]">
                      No complaints registered yet.
                    </td>
                  </tr>
                ) : (
                  recentComplaints.map((c) => (
                    <tr
                      key={c.complaintId}
                      onClick={() => onSelectComplaint(c)}
                      className="hover:bg-[#1E2E4A]/70 transition-colors cursor-pointer"
                    >
                      <td className="py-3 px-4 font-mono font-medium text-[#3B82F6] tabular-nums whitespace-nowrap">
                        {c.complaintId}
                      </td>
                      <td className="py-3 px-4 text-[#F8FAFC] font-medium">
                        <div className="truncate max-w-[180px]">{c.customerName}</div>
                        <div className="text-[11px] text-[#94A3B8]">{c.category}</div>
                      </td>
                      <td className="py-3 px-4">
                        <PriorityText priority={c.priority} />
                      </td>
                      <td className="py-3 px-4">
                        <EscalationText level={c.escalationLevel} />
                      </td>
                      <td className="py-3 px-4">
                        <StatusText status={c.status} />
                      </td>
                      <td className="py-3 px-4 text-[#94A3B8] whitespace-nowrap">
                        {c.assignedOfficerName}
                      </td>
                    </tr>
                  ))
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Right Stack: Critical Queue + Recent Activity */}
        <div className="space-y-5">
          <div className="bg-[#17243A] border border-[#26354D] rounded-xl p-5">
            <div className="flex items-center justify-between mb-3">
              <h3 className="text-sm font-semibold text-[#F8FAFC]">Critical &amp; Escalated</h3>
              <button
                onClick={() => onNavigate('ESCALATION')}
                className="text-xs text-[#F59E0B] hover:underline cursor-pointer"
              >
                Open queue
              </button>
            </div>
            <div className="divide-y divide-[#26354D]">
              {criticalQueue.length === 0 ? (
                <p className="text-xs text-[#94A3B8] py-3">No active critical escalations.</p>
              ) : (
                criticalQueue.map((c) => (
                  <button
                    key={c.complaintId}
                    onClick={() => onSelectComplaint(c)}
                    className="w-full text-left py-2.5 first:pt-1 last:pb-0 hover:bg-[#1E2E4A]/50 transition-colors cursor-pointer"
                  >
                    <div className="flex items-center justify-between gap-2 text-xs">
                      <span className="font-mono font-medium text-[#F8FAFC]">{c.complaintId}</span>
                      <EscalationText level={c.escalationLevel} />
                    </div>
                    <div className="text-xs text-[#94A3B8] truncate mt-0.5">
                      {c.customerName} · {c.category}
                    </div>
                  </button>
                ))
              )}
            </div>
          </div>

          <div className="bg-[#17243A] border border-[#26354D] rounded-xl p-5">
            <h3 className="text-sm font-semibold text-[#F8FAFC] mb-3">Recent Activity</h3>
            <div className="divide-y divide-[#26354D]">
              {activityLogs.slice(0, 5).map((log) => (
                <div key={log.id} className="py-2.5 first:pt-1 last:pb-0">
                  <div className="flex items-center justify-between gap-2 text-[11px] text-[#94A3B8]">
                    <span className="font-mono text-[#3B82F6]">{log.targetId || log.actionType}</span>
                    <span className="tabular-nums">{formatTime(log.createdAt)}</span>
                  </div>
                  <p className="text-xs text-[#F8FAFC] mt-0.5 leading-snug">{log.details}</p>
                </div>
              ))}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

function KpiCard({
  title,
  value,
  meta,
  accent,
}: {
  title: string;
  value: string;
  meta: string;
  accent: string;
}) {
  return (
    <div className="bg-[#17243A] border border-[#26354D] rounded-xl p-5 flex flex-col justify-between">
      <div className="flex items-center justify-between gap-2">
        <span className="text-xs font-medium text-[#94A3B8]">{title}</span>
        <span className="w-2.5 h-2.5 rounded-sm shrink-0" style={{ backgroundColor: accent }} />
      </div>
      <div className="text-3xl font-bold tabular-nums text-[#F8FAFC] my-2">{value}</div>
      <div className="text-xs text-[#94A3B8]">{meta}</div>
    </div>
  );
}
