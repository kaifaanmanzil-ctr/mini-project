import React, { useState } from 'react';
import { Download, GitBranch, Search, Trash2, X } from 'lucide-react';
import { ComplaintLinkedList } from '../ds/ComplaintLinkedList';
import {
  Complaint,
  ComplaintStatus,
  ESCALATION_META,
  EscalationLevel,
  Officer,
  PRIORITY_META,
  Priority,
  STATUS_META,
} from '../types/resolvex';
import { api, WorkspacePayload } from '../lib/api';
import { exportComplaintsToCsv } from '../lib/csv';
import { EscalationText, PriorityText, StatusText } from './StatusIndicator';
import { LinkedListModal } from './LinkedListModal';

export function AllComplaintsView({
  linkedList,
  officers,
  isAdmin,
  searchQuery,
  onSearchChange,
  onWorkspaceUpdated,
  onNotify,
  onJumpToEscalate,
}: {
  linkedList: ComplaintLinkedList;
  officers: Officer[];
  isAdmin: boolean;
  searchQuery: string;
  onSearchChange: (q: string) => void;
  onWorkspaceUpdated: (w: WorkspacePayload) => void;
  onNotify: (msg: string, kind: 'success' | 'error' | 'info') => void;
  onJumpToEscalate: (complaintId: string) => void;
}) {
  const [statusFilter, setStatusFilter] = useState<ComplaintStatus | 'ALL'>('ALL');
  const [priorityFilter, setPriorityFilter] = useState<Priority | 'ALL'>('ALL');
  const [sortBy, setSortBy] = useState<'date' | 'priority' | 'escalation'>('date');
  const [showInspector, setShowInspector] = useState(false);
  const [editing, setEditing] = useState<Complaint | null>(null);

  const filteredList = linkedList.filter(searchQuery, statusFilter, priorityFilter, 'ALL');
  if (sortBy === 'date') filteredList.sortByDateDescending();
  else if (sortBy === 'priority') filteredList.sortByPriorityAndEscalationDescending();
  else filteredList.sortByEscalationDescending();

  const rows = filteredList.toArray();

  const handleDelete = async (complaintId: string) => {
    try {
      const res = await api.deleteComplaint(complaintId);
      onWorkspaceUpdated(res.workspace);
      onNotify(`Deleted ${complaintId} from database and Linked List.`, 'info');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Delete failed.', 'error');
    }
  };

  const formatDate = (iso: string) => {
    const d = new Date(iso);
    return Number.isNaN(d.getTime())
      ? ''
      : d.toLocaleString(undefined, { month: 'short', day: 'numeric', hour: '2-digit', minute: '2-digit' });
  };

  return (
    <div className="space-y-5">
      {/* Filter & Actions Bar */}
      <div className="bg-[#17243A] border border-[#26354D] rounded-xl p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="relative flex-1 min-w-[240px] max-w-md">
            <Search className="w-4 h-4 text-[#94A3B8] absolute left-3 top-1/2 -translate-y-1/2" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => onSearchChange(e.target.value)}
              placeholder="Search ID, customer, category, officer..."
              className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg pl-9 pr-3.5 py-2 text-xs text-[#F8FAFC] focus:outline-none focus:border-[#3B82F6]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <select
              value={priorityFilter}
              onChange={(e) => setPriorityFilter(e.target.value as Priority | 'ALL')}
              className="bg-[#0F172A] border border-[#26354D] rounded-lg px-3 py-2 text-xs text-[#F8FAFC] focus:outline-none focus:border-[#3B82F6]"
            >
              <option value="ALL">All Priorities</option>
              <option value="CRITICAL">Critical</option>
              <option value="HIGH">High</option>
              <option value="MEDIUM">Medium</option>
              <option value="LOW">Low</option>
            </select>

            <select
              value={sortBy}
              onChange={(e) => setSortBy(e.target.value as 'date' | 'priority' | 'escalation')}
              className="bg-[#0F172A] border border-[#26354D] rounded-lg px-3 py-2 text-xs text-[#F8FAFC] focus:outline-none focus:border-[#3B82F6]"
            >
              <option value="date">Sort: Newest First (Merge Sort)</option>
              <option value="priority">Sort: Priority High → Low</option>
              <option value="escalation">Sort: Escalation Tier High → Low</option>
            </select>

            <button
              onClick={() => setShowInspector(true)}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#0F172A] hover:bg-[#1E2E4A] border border-[#26354D] text-xs font-medium text-[#F8FAFC] transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <GitBranch className="w-3.5 h-3.5 text-[#3B82F6]" />
              <span>Inspect Linked List</span>
            </button>

            <button
              onClick={() => {
                exportComplaintsToCsv(filteredList);
                onNotify(`Exported ${rows.length} complaints to CSV.`, 'success');
              }}
              className="inline-flex items-center gap-1.5 px-3 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-medium text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
            >
              <Download className="w-3.5 h-3.5" />
              <span>Export CSV</span>
            </button>
          </div>
        </div>

        <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#26354D]">
          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#0F172A] border border-[#26354D] rounded-lg">
            {(['ALL', 'OPEN', 'IN_PROGRESS', 'ESCALATED', 'RESOLVED', 'CLOSED'] as const).map((st) => (
              <button
                key={st}
                onClick={() => setStatusFilter(st)}
                className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                  statusFilter === st
                    ? 'bg-[#3B82F6] text-white'
                    : 'text-[#94A3B8] hover:text-[#F8FAFC]'
                }`}
              >
                {st === 'ALL' ? 'All Statuses' : STATUS_META[st].label}
              </button>
            ))}
          </div>

          <span className="text-xs text-[#94A3B8] tabular-nums">
            Showing {rows.length} of {linkedList.size()} Linked List nodes
          </span>
        </div>
      </div>

      {/* Table */}
      <div className="bg-[#17243A] border border-[#26354D] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#111827] border-b border-[#26354D] text-[11px] font-medium text-[#94A3B8]">
                <th className="py-3 px-4">Complaint ID</th>
                <th className="py-3 px-4">Customer</th>
                <th className="py-3 px-4">Category</th>
                <th className="py-3 px-4">Priority</th>
                <th className="py-3 px-4">Escalation</th>
                <th className="py-3 px-4">Status</th>
                <th className="py-3 px-4">Officer</th>
                <th className="py-3 px-4">Submitted</th>
                <th className="py-3 px-4 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#26354D] text-xs">
              {rows.length === 0 ? (
                <tr>
                  <td colSpan={9} className="py-10 text-center text-[#94A3B8]">
                    No complaints match your current filter criteria.
                  </td>
                </tr>
              ) : (
                rows.map((c) => (
                  <tr key={c.complaintId} className="hover:bg-[#1E2E4A]/70 transition-colors">
                    <td className="py-3 px-4 font-mono font-medium text-[#3B82F6] tabular-nums whitespace-nowrap">
                      {c.complaintId}
                    </td>
                    <td className="py-3 px-4">
                      <div className="text-[#F8FAFC] font-medium">{c.customerName}</div>
                      <div className="text-[11px] text-[#94A3B8]">{c.customerContact}</div>
                    </td>
                    <td className="py-3 px-4 text-[#94A3B8] whitespace-nowrap">{c.category}</td>
                    <td className="py-3 px-4">
                      <PriorityText priority={c.priority} />
                    </td>
                    <td className="py-3 px-4">
                      <EscalationText level={c.escalationLevel} />
                    </td>
                    <td className="py-3 px-4">
                      <StatusText status={c.status} />
                    </td>
                    <td className="py-3 px-4 text-[#F8FAFC] whitespace-nowrap">{c.assignedOfficerName}</td>
                    <td className="py-3 px-4 text-[#94A3B8] font-mono tabular-nums whitespace-nowrap">
                      {formatDate(c.submissionDate)}
                    </td>
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => setEditing(c)}
                          className="px-2.5 py-1 rounded border border-[#26354D] bg-[#0F172A] hover:bg-[#1E2E4A] text-[11px] font-medium text-[#F8FAFC] cursor-pointer"
                        >
                          Edit
                        </button>
                        {c.status !== 'RESOLVED' && c.status !== 'CLOSED' && (
                          <button
                            onClick={() => onJumpToEscalate(c.complaintId)}
                            className="px-2.5 py-1 rounded border border-[#F59E0B]/40 bg-[#F59E0B]/10 hover:bg-[#F59E0B]/20 text-[11px] font-medium text-[#F59E0B] cursor-pointer"
                          >
                            Escalate
                          </button>
                        )}
                        {isAdmin && (
                          <button
                            onClick={() => handleDelete(c.complaintId)}
                            className="p-1.5 rounded border border-[#EF4444]/30 text-[#EF4444] hover:bg-[#EF4444]/15 cursor-pointer"
                            title="Delete complaint"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        </div>
      </div>

      {showInspector && (
        <LinkedListModal linkedList={filteredList} onClose={() => setShowInspector(false)} />
      )}

      {editing && (
        <EditComplaintModal
          complaint={editing}
          officers={officers}
          onClose={() => setEditing(null)}
          onSaved={(w) => {
            setEditing(null);
            onWorkspaceUpdated(w);
            onNotify(`Updated ${editing.complaintId} in storage and Linked List.`, 'success');
          }}
        />
      )}
    </div>
  );
}

function EditComplaintModal({
  complaint,
  officers,
  onClose,
  onSaved,
}: {
  complaint: Complaint;
  officers: Officer[];
  onClose: () => void;
  onSaved: (w: WorkspacePayload) => void;
}) {
  const [customerName, setCustomerName] = useState(complaint.customerName);
  const [customerContact, setCustomerContact] = useState(complaint.customerContact);
  const [priority, setPriority] = useState<Priority>(complaint.priority);
  const [status, setStatus] = useState<ComplaintStatus>(complaint.status);
  const [escalationLevel, setEscalationLevel] = useState<EscalationLevel>(complaint.escalationLevel);
  const [officerId, setOfficerId] = useState(
    complaint.assignedOfficerId ? String(complaint.assignedOfficerId) : '',
  );
  const [description, setDescription] = useState(complaint.description);
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSave = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      const res = await api.updateComplaint(complaint.complaintId, {
        customerName,
        customerContact,
        priority,
        escalationLevel,
        status,
        assignedOfficerId: officerId ? Number(officerId) : null,
        description,
      });
      onSaved(res.workspace);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to update complaint.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <form
        onSubmit={handleSave}
        className="bg-[#111827] border border-[#26354D] rounded-xl w-full max-w-lg p-6 space-y-4"
      >
        <div className="flex items-center justify-between border-b border-[#26354D] pb-3">
          <div>
            <h3 className="text-base font-semibold text-[#F8FAFC]">
              Update Complaint · <span className="font-mono text-[#3B82F6]">{complaint.complaintId}</span>
            </h3>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Customer Name</label>
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3 py-2 text-sm text-[#F8FAFC]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Contact</label>
            <input
              type="text"
              required
              value={customerContact}
              onChange={(e) => setCustomerContact(e.target.value)}
              className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3 py-2 text-sm text-[#F8FAFC]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Priority</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3 py-2 text-sm text-[#F8FAFC]"
            >
              {(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as Priority[]).map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_META[p].label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Status</label>
            <select
              value={status}
              onChange={(e) => setStatus(e.target.value as ComplaintStatus)}
              className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3 py-2 text-sm text-[#F8FAFC]"
            >
              {(['OPEN', 'IN_PROGRESS', 'ESCALATED', 'RESOLVED', 'CLOSED'] as ComplaintStatus[]).map((s) => (
                <option key={s} value={s}>
                  {STATUS_META[s].label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Escalation Tier</label>
            <select
              value={escalationLevel}
              onChange={(e) => setEscalationLevel(e.target.value as EscalationLevel)}
              className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3 py-2 text-sm text-[#F8FAFC]"
            >
              {(['LEVEL_1', 'LEVEL_2', 'LEVEL_3', 'LEVEL_4'] as EscalationLevel[]).map((l) => (
                <option key={l} value={l}>
                  {ESCALATION_META[l].label}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Assigned Officer</label>
            <select
              value={officerId}
              onChange={(e) => setOfficerId(e.target.value)}
              className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3 py-2 text-sm text-[#F8FAFC]"
            >
              <option value="">Unassigned</option>
              {officers.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.fullName}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div>
          <label className="block text-xs text-[#94A3B8] mb-1">Description</label>
          <textarea
            rows={3}
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3 py-2 text-sm text-[#F8FAFC]"
          />
        </div>

        {error && <div className="text-xs text-[#EF4444]">{error}</div>}

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#26354D] text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-semibold text-white cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Changes'}
          </button>
        </div>
      </form>
    </div>
  );
}
