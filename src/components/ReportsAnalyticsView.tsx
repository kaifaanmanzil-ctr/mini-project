import React from 'react';
import { Download } from 'lucide-react';
import { ComplaintLinkedList } from '../ds/ComplaintLinkedList';
import {
  DashboardStats,
  ESCALATION_META,
  EscalationLevel,
  PRIORITY_META,
  Priority,
} from '../types/resolvex';
import { exportComplaintsToCsv } from '../lib/csv';
import { DonutChart, HorizontalBarChart, TrendLineChart } from './Charts';

export function ReportsAnalyticsView({
  stats,
  linkedList,
  onNotify,
}: {
  stats: DashboardStats;
  linkedList: ComplaintLinkedList;
  onNotify: (msg: string, kind: 'success' | 'error' | 'info') => void;
}) {
  const complaints = linkedList.toArray();
  const resolutionRate =
    stats.totalComplaints === 0 ? 0 : (stats.resolvedComplaints / stats.totalComplaints) * 100;

  // Category distribution
  const catCounts = new Map<string, number>();
  for (const c of complaints) {
    catCounts.set(c.category, (catCounts.get(c.category) ?? 0) + 1);
  }
  const categoryData = Array.from(catCounts.entries())
    .sort((a, b) => b[1] - a[1])
    .map(([label, value]) => ({ label, value, color: '#3B82F6' }));

  // Priority breakdown
  const priorityOrder: Priority[] = ['CRITICAL', 'HIGH', 'MEDIUM', 'LOW'];
  const priorityData = priorityOrder.map((p) => ({
    label: PRIORITY_META[p].label,
    value: complaints.filter((c) => c.priority === p).length,
    color: PRIORITY_META[p].color,
  }));

  // Escalation tier breakdown
  const levelOrder: EscalationLevel[] = ['LEVEL_1', 'LEVEL_2', 'LEVEL_3', 'LEVEL_4'];
  const escalationData = levelOrder.map((l) => ({
    label: ESCALATION_META[l].label,
    value: complaints.filter((c) => c.escalationLevel === l).length,
    color: ESCALATION_META[l].color,
  }));

  // Daily submission trend grouped by date
  const dayCounts = new Map<string, { ts: number; count: number }>();
  for (const c of complaints) {
    const d = new Date(c.submissionDate);
    if (Number.isNaN(d.getTime())) continue;
    const key = d.toLocaleDateString(undefined, { month: 'short', day: 'numeric' });
    const dayStart = new Date(d.getFullYear(), d.getMonth(), d.getDate()).getTime();
    const prev = dayCounts.get(key);
    dayCounts.set(key, { ts: dayStart, count: (prev?.count ?? 0) + 1 });
  }
  const trendPoints = Array.from(dayCounts.entries())
    .sort((a, b) => a[1].ts - b[1].ts)
    .map(([label, entry]) => ({ label, value: entry.count }));

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-[#F8FAFC]">
            Enterprise Reports &amp; SLA Analytics
          </h2>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            Dynamic metrics aggregated across {linkedList.size()} tracked complaints.
          </p>
        </div>

        <button
          onClick={() => {
            exportComplaintsToCsv(linkedList, 'resolvex_analytics_report.csv');
            onNotify('Exported full analytics CSV report.', 'success');
          }}
          className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Download className="w-3.5 h-3.5" />
          <span>Export CSV Report</span>
        </button>
      </div>

      {/* Summary KPI Row */}
      <div className="grid grid-cols-1 md:grid-cols-3 gap-5">
        <div className="bg-[#17243A] border border-[#26354D] rounded-xl p-5">
          <div className="text-xs text-[#94A3B8]">Resolution Rate</div>
          <div className="text-3xl font-bold tabular-nums text-[#10B981] my-2">
            {resolutionRate.toFixed(1)}%
          </div>
          <div className="text-xs text-[#94A3B8]">
            {stats.resolvedComplaints} of {stats.totalComplaints} complaints resolved
          </div>
        </div>

        <div className="bg-[#17243A] border border-[#26354D] rounded-xl p-5">
          <div className="text-xs text-[#94A3B8]">Average Resolution Time</div>
          <div className="text-3xl font-bold tabular-nums text-[#3B82F6] my-2">
            {stats.avgResolutionHours.toFixed(1)}h
          </div>
          <div className="text-xs text-[#94A3B8]">Submission to final closure</div>
        </div>

        <div className="bg-[#17243A] border border-[#26354D] rounded-xl p-5">
          <div className="text-xs text-[#94A3B8]">Customer Satisfaction (CSAT)</div>
          <div className="text-3xl font-bold tabular-nums text-[#F59E0B] my-2">
            {stats.avgSatisfaction.toFixed(2)} / 5.0
          </div>
          <div className="text-xs text-[#94A3B8]">Mean post-resolution survey score</div>
        </div>
      </div>

      {/* 2x2 Charts Grid */}
      <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
        <HorizontalBarChart
          title="Complaints by Category"
          subtitle="Distribution across service areas"
          data={categoryData}
        />
        <DonutChart
          title="Priority Breakdown"
          subtitle="Severity distribution across all tickets"
          data={priorityData}
        />
        <HorizontalBarChart
          title="Escalation Tier Distribution"
          subtitle="Tickets distributed across L1–L4 support tiers"
          data={escalationData}
        />
        <TrendLineChart
          title="Submission Volume Trend"
          subtitle="Ticket intake by submission date"
          points={trendPoints}
        />
      </div>
    </div>
  );
}
