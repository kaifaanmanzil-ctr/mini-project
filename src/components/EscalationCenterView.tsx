import React, { useEffect, useState } from 'react';
import { ComplaintLinkedList } from '../ds/ComplaintLinkedList';
import {
  ESCALATION_META,
  EscalationLevel,
  EscalationLog,
  Officer,
  PRIORITY_META,
  Priority,
} from '../types/resolvex';
import { api, WorkspacePayload } from '../lib/api';
import { EscalationText, PriorityText, StatusText } from './StatusIndicator';

export function EscalationCenterView({
  linkedList,
  officers,
  escalationLogs,
  initialSelectedId,
  onWorkspaceUpdated,
  onNotify,
}: {
  linkedList: ComplaintLinkedList;
  officers: Officer[];
  escalationLogs: EscalationLog[];
  initialSelectedId: string | null;
  onWorkspaceUpdated: (w: WorkspacePayload) => void;
  onNotify: (msg: string, kind: 'success' | 'error' | 'info') => void;
}) {
  const activeQueue = linkedList.clone();
  const activeOnly = new ComplaintLinkedList();
  let node = activeQueue.getHead();
  while (node !== null) {
    if (node.data.status !== 'RESOLVED' && node.data.status !== 'CLOSED') {
      activeOnly.insertAtEnd(node.data);
    }
    node = node.next;
  }
  activeOnly.sortByEscalationDescending();
  const queueRows = activeOnly.toArray();

  const [selectedId, setSelectedId] = useState<string>(
    initialSelectedId || (queueRows[0]?.complaintId ?? ''),
  );
  const [targetLevel, setTargetLevel] = useState<EscalationLevel>('LEVEL_3');
  const [targetPriority, setTargetPriority] = useState<Priority>('CRITICAL');
  const [assignedOfficerId, setAssignedOfficerId] = useState<string>('');
  const [reason, setReason] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const selectedComplaint = selectedId ? linkedList.findById(selectedId) : queueRows[0] ?? null;

  useEffect(() => {
    if (initialSelectedId) {
      setSelectedId(initialSelectedId);
    }
  }, [initialSelectedId]);

  useEffect(() => {
    if (selectedComplaint) {
      setTargetLevel(ESCALATION_META[selectedComplaint.escalationLevel].next);
      setTargetPriority(selectedComplaint.priority === 'LOW' ? 'MEDIUM' : 'CRITICAL');
      setAssignedOfficerId(
        selectedComplaint.assignedOfficerId ? String(selectedComplaint.assignedOfficerId) : '',
      );
    }
  }, [selectedComplaint?.complaintId]);

  const handleEscalate = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedComplaint) return;
    if (reason.trim().length < 8) {
      onNotify('Please provide an escalation justification (at least 8 characters).', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.escalateComplaint(selectedComplaint.complaintId, {
        toLevel: targetLevel,
        priority: targetPriority,
        assignedOfficerId: assignedOfficerId ? Number(assignedOfficerId) : null,
        reason: reason.trim(),
      });
      setReason('');
      onWorkspaceUpdated(res.workspace);
      onNotify(`Escalated ${selectedComplaint.complaintId} to ${ESCALATION_META[targetLevel].shortLabel}.`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Escalation failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const visibleLogs = selectedComplaint
    ? escalationLogs.filter((l) => l.complaintId === selectedComplaint.complaintId)
    : escalationLogs.slice(0, 10);

  const isSlaBreached = (slaIso: string) => Date.now() > new Date(slaIso).getTime();

  const formatTime = (iso: string) => {
    const d = new Date(iso);
    return Number.isNaN(d.getTime())
      ? ''
      : d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
      {/* Left: Active Escalation Queue */}
      <div className="xl:col-span-2 bg-[#17243A] border border-[#26354D] rounded-xl overflow-hidden flex flex-col">
        <div className="px-5 py-4 border-b border-[#26354D] flex items-center justify-between">
          <div>
            <h2 className="text-sm font-semibold text-[#F8FAFC]">
              Active Escalation Queue ({queueRows.length})
            </h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Ordered by Escalation Tier and Priority via ComplaintLinkedList Merge Sort
            </p>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#111827] border-b border-[#26354D] text-[11px] font-medium text-[#94A3B8]">
                <th className="py-2.5 px-4">Complaint ID</th>
                <th className="py-2.5 px-4">Customer</th>
                <th className="py-2.5 px-4">Priority</th>
                <th className="py-2.5 px-4">Current Tier</th>
                <th className="py-2.5 px-4">Status</th>
                <th className="py-2.5 px-4">Officer</th>
                <th className="py-2.5 px-4">SLA</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#26354D] text-xs">
              {queueRows.length === 0 ? (
                <tr>
                  <td colSpan={7} className="py-10 text-center text-[#94A3B8]">
                    All active complaints are resolved.
                  </td>
                </tr>
              ) : (
                queueRows.map((c) => {
                  const isSelected = selectedComplaint?.complaintId === c.complaintId;
                  const breached = isSlaBreached(c.slaDueDate);
                  return (
                    <tr
                      key={c.complaintId}
                      onClick={() => setSelectedId(c.complaintId)}
                      className={`cursor-pointer transition-colors ${
                        isSelected ? 'bg-[#3B82F6]/15' : 'hover:bg-[#1E2E4A]/70'
                      }`}
                    >
                      <td className="py-3 px-4 font-mono font-medium text-[#3B82F6] tabular-nums whitespace-nowrap">
                        {c.complaintId}
                      </td>
                      <td className="py-3 px-4 text-[#F8FAFC] font-medium">{c.customerName}</td>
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
                      <td
                        className={`py-3 px-4 font-mono text-[11px] whitespace-nowrap ${
                          breached ? 'text-[#EF4444] font-semibold' : 'text-[#10B981]'
                        }`}
                      >
                        {breached ? 'SLA Breached' : 'Within SLA'}
                      </td>
                    </tr>
                  );
                })
              )}
            </tbody>
          </table>
        </div>
      </div>

      {/* Right: Escalation Action Form & Audit Trail */}
      <div className="space-y-5">
        <form
          onSubmit={handleEscalate}
          className="bg-[#17243A] border border-[#26354D] rounded-xl p-5 space-y-4"
        >
          <div>
            <h3 className="text-sm font-semibold text-[#F59E0B]">Escalate Complaint</h3>
            <p className="text-xs font-mono text-[#3B82F6] mt-1">
              {selectedComplaint
                ? `${selectedComplaint.complaintId} · ${selectedComplaint.customerName}`
                : 'Select a ticket from the queue'}
            </p>
          </div>

          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Target Escalation Tier</label>
            <select
              value={targetLevel}
              onChange={(e) => setTargetLevel(e.target.value as EscalationLevel)}
              className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3 py-2 text-xs text-[#F8FAFC]"
            >
              {(['LEVEL_1', 'LEVEL_2', 'LEVEL_3', 'LEVEL_4'] as EscalationLevel[]).map((l) => (
                <option key={l} value={l}>
                  {ESCALATION_META[l].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Updated Priority</label>
            <select
              value={targetPriority}
              onChange={(e) => setTargetPriority(e.target.value as Priority)}
              className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3 py-2 text-xs text-[#F8FAFC]"
            >
              {(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as Priority[]).map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_META[p].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Assign Senior Officer</label>
            <select
              value={assignedOfficerId}
              onChange={(e) => setAssignedOfficerId(e.target.value)}
              className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3 py-2 text-xs text-[#F8FAFC]"
            >
              <option value="">Keep Current Officer</option>
              {officers
                .filter((o) => o.active)
                .map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.fullName} ({ESCALATION_META[o.maxEscalationLevel].shortLabel})
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Escalation Reason *</label>
            <textarea
              rows={3}
              required
              value={reason}
              onChange={(e) => setReason(e.target.value)}
              placeholder="Explain SLA risk, business impact, or specialist need..."
              className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3 py-2 text-xs text-[#F8FAFC]"
            />
          </div>

          <button
            type="submit"
            disabled={!selectedComplaint || submitting}
            className="w-full py-2.5 px-4 rounded-lg bg-[#F59E0B] hover:bg-[#D97706] disabled:opacity-50 text-[#0B1120] text-xs font-semibold transition-colors cursor-pointer"
          >
            {submitting ? 'Escalating...' : 'Confirm Escalation'}
          </button>
        </form>

        {/* Escalation Audit History */}
        <div className="bg-[#17243A] border border-[#26354D] rounded-xl p-5">
          <h3 className="text-sm font-semibold text-[#F8FAFC] mb-3">
            Escalation Audit Trail {selectedComplaint ? `· ${selectedComplaint.complaintId}` : ''}
          </h3>
          <div className="divide-y divide-[#26354D]">
            {visibleLogs.length === 0 ? (
              <p className="text-xs text-[#94A3B8] py-2">No escalation events recorded for this ticket.</p>
            ) : (
              visibleLogs.map((log) => (
                <div key={log.id} className="py-2.5 first:pt-1 last:pb-0 space-y-1">
                  <div className="flex items-center justify-between text-[11px] font-mono">
                    <span className="text-[#F59E0B]">
                      {log.fromLevel} → {log.toLevel}
                    </span>
                    <span className="text-[#94A3B8] tabular-nums">{formatTime(log.escalatedAt)}</span>
                  </div>
                  <p className="text-xs text-[#F8FAFC]">{log.reason}</p>
                  <div className="text-[11px] text-[#94A3B8]">
                    By {log.escalatedBy} · Assigned to {log.assignedOfficerName}
                  </div>
                </div>
              ))
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
