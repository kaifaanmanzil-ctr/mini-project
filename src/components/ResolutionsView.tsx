import React, { useState } from 'react';
import { ComplaintLinkedList } from '../ds/ComplaintLinkedList';
import { Officer, ROOT_CAUSE_OPTIONS, Resolution } from '../types/resolvex';
import { api, WorkspacePayload } from '../lib/api';
import { EscalationText, PriorityText, StatusText } from './StatusIndicator';

export function ResolutionsView({
  linkedList,
  officers,
  resolutions,
  onWorkspaceUpdated,
  onNotify,
}: {
  linkedList: ComplaintLinkedList;
  officers: Officer[];
  resolutions: Resolution[];
  onWorkspaceUpdated: (w: WorkspacePayload) => void;
  onNotify: (msg: string, kind: 'success' | 'error' | 'info') => void;
}) {
  const pendingRows = linkedList
    .toArray()
    .filter((c) => c.status !== 'RESOLVED' && c.status !== 'CLOSED');

  const [selectedId, setSelectedId] = useState<string>(pendingRows[0]?.complaintId ?? '');
  const [officerId, setOfficerId] = useState<string>(
    officers.find((o) => o.active) ? String(officers.find((o) => o.active)!.id) : '',
  );
  const [rootCause, setRootCause] = useState(ROOT_CAUSE_OPTIONS[0]);
  const [csat, setCsat] = useState(5);
  const [summary, setSummary] = useState('');
  const [submitting, setSubmitting] = useState(false);

  const selectedTicket =
    pendingRows.find((c) => c.complaintId === selectedId) ?? pendingRows[0] ?? null;

  const handleResolve = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!selectedTicket) return;
    if (summary.trim().length < 10) {
      onNotify('Resolution summary must be at least 10 characters.', 'error');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.resolveComplaint(selectedTicket.complaintId, {
        officerId: officerId ? Number(officerId) : null,
        rootCause,
        summary: summary.trim(),
        satisfactionScore: csat,
      });
      setSummary('');
      onWorkspaceUpdated(res.workspace);
      onNotify(`Complaint ${selectedTicket.complaintId} marked Resolved.`, 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Resolution failed.', 'error');
    } finally {
      setSubmitting(false);
    }
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return Number.isNaN(d.getTime())
      ? ''
      : d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 xl:grid-cols-3 gap-6">
        {/* Pending Resolution Queue */}
        <div className="xl:col-span-2 bg-[#17243A] border border-[#26354D] rounded-xl overflow-hidden flex flex-col">
          <div className="px-5 py-4 border-b border-[#26354D]">
            <h2 className="text-sm font-semibold text-[#F8FAFC]">
              Pending Resolution Queue ({pendingRows.length})
            </h2>
            <p className="text-xs text-[#94A3B8] mt-0.5">
              Select an open or escalated complaint to record root cause and close the ticket.
            </p>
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
                </tr>
              </thead>
              <tbody className="divide-y divide-[#26354D] text-xs">
                {pendingRows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="py-10 text-center text-[#94A3B8]">
                      All complaints have been resolved.
                    </td>
                  </tr>
                ) : (
                  pendingRows.map((c) => {
                    const active = selectedTicket?.complaintId === c.complaintId;
                    return (
                      <tr
                        key={c.complaintId}
                        onClick={() => setSelectedId(c.complaintId)}
                        className={`cursor-pointer transition-colors ${
                          active ? 'bg-[#10B981]/12' : 'hover:bg-[#1E2E4A]/70'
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
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>

        {/* Record Official Resolution Form */}
        <form
          onSubmit={handleResolve}
          className="bg-[#17243A] border border-[#26354D] rounded-xl p-5 space-y-4"
        >
          <div>
            <h3 className="text-sm font-semibold text-[#10B981]">Record Official Resolution</h3>
            <p className="text-xs font-mono text-[#3B82F6] mt-1">
              {selectedTicket
                ? `${selectedTicket.complaintId} · ${selectedTicket.customerName}`
                : 'No pending complaints'}
            </p>
          </div>

          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Resolving Officer</label>
            <select
              value={officerId}
              onChange={(e) => setOfficerId(e.target.value)}
              className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3 py-2 text-xs text-[#F8FAFC]"
            >
              <option value="">Current Signed-In User</option>
              {officers
                .filter((o) => o.active)
                .map((o) => (
                  <option key={o.id} value={o.id}>
                    {o.fullName}
                  </option>
                ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Root Cause Classification</label>
            <select
              value={rootCause}
              onChange={(e) => setRootCause(e.target.value)}
              className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3 py-2 text-xs text-[#F8FAFC]"
            >
              {ROOT_CAUSE_OPTIONS.map((rc) => (
                <option key={rc} value={rc}>
                  {rc}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Customer Satisfaction (1–5)</label>
            <div className="grid grid-cols-5 gap-1.5">
              {[1, 2, 3, 4, 5].map((score) => (
                <button
                  key={score}
                  type="button"
                  onClick={() => setCsat(score)}
                  className={`py-1.5 rounded-lg text-xs font-mono font-semibold border transition-colors cursor-pointer ${
                    csat === score
                      ? 'bg-[#10B981] border-[#10B981] text-[#0B1120]'
                      : 'bg-[#0F172A] border-[#26354D] text-[#94A3B8] hover:text-[#F8FAFC]'
                  }`}
                >
                  {score}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Resolution Summary *</label>
            <textarea
              rows={3}
              required
              value={summary}
              onChange={(e) => setSummary(e.target.value)}
              placeholder="Document corrective action taken and customer confirmation..."
              className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3 py-2 text-xs text-[#F8FAFC]"
            />
          </div>

          <button
            type="submit"
            disabled={!selectedTicket || submitting}
            className="w-full py-2.5 px-4 rounded-lg bg-[#10B981] hover:bg-[#059669] disabled:opacity-50 text-[#0B1120] text-xs font-semibold transition-colors cursor-pointer"
          >
            {submitting ? 'Saving Resolution...' : 'Mark Complaint Resolved'}
          </button>
        </form>
      </div>

      {/* Completed Resolutions Ledger */}
      <div className="bg-[#17243A] border border-[#26354D] rounded-xl overflow-hidden">
        <div className="px-5 py-4 border-b border-[#26354D]">
          <h3 className="text-sm font-semibold text-[#F8FAFC]">
            Completed Resolutions Ledger ({resolutions.length})
          </h3>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#111827] border-b border-[#26354D] text-[11px] font-medium text-[#94A3B8]">
                <th className="py-2.5 px-4">Complaint ID</th>
                <th className="py-2.5 px-4">Customer</th>
                <th className="py-2.5 px-4">Resolved By</th>
                <th className="py-2.5 px-4">Root Cause</th>
                <th className="py-2.5 px-4">CSAT</th>
                <th className="py-2.5 px-4">Resolved At</th>
                <th className="py-2.5 px-4">Summary</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#26354D] text-xs">
              {resolutions.map((r) => (
                <tr key={r.id} className="hover:bg-[#1E2E4A]/70 transition-colors">
                  <td className="py-3 px-4 font-mono text-[#3B82F6] tabular-nums whitespace-nowrap">
                    {r.complaintId}
                  </td>
                  <td className="py-3 px-4 text-[#F8FAFC] font-medium">{r.customerName}</td>
                  <td className="py-3 px-4 text-[#F8FAFC] whitespace-nowrap">{r.resolvedByName}</td>
                  <td className="py-3 px-4 text-[#94A3B8] whitespace-nowrap">{r.rootCause}</td>
                  <td className="py-3 px-4 font-mono tabular-nums text-[#10B981] font-semibold">
                    {r.satisfactionScore} / 5
                  </td>
                  <td className="py-3 px-4 font-mono tabular-nums text-[#94A3B8] whitespace-nowrap">
                    {formatDate(r.resolvedAt)}
                  </td>
                  <td className="py-3 px-4 text-[#94A3B8] max-w-md">{r.resolutionSummary}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
