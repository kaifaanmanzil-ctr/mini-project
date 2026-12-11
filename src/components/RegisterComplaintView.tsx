import React, { useState } from 'react';
import {
  COMPLAINT_CATEGORIES,
  ESCALATION_META,
  EscalationLevel,
  Officer,
  PRIORITY_META,
  Priority,
} from '../types/resolvex';
import { api, WorkspacePayload } from '../lib/api';

function formatLocalDatetimeInput(date: Date): string {
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

export function RegisterComplaintView({
  nextComplaintId,
  officers,
  onSuccess,
  onCancel,
}: {
  nextComplaintId: string;
  officers: Officer[];
  onSuccess: (workspace: WorkspacePayload, createdId: string) => void;
  onCancel: () => void;
}) {
  const activeOfficers = officers.filter((o) => o.active);

  const [customerName, setCustomerName] = useState('');
  const [customerContact, setCustomerContact] = useState('');
  const [customerEmail, setCustomerEmail] = useState('');
  const [category, setCategory] = useState(COMPLAINT_CATEGORIES[0]);
  const [priority, setPriority] = useState<Priority>('MEDIUM');
  const [escalationLevel, setEscalationLevel] = useState<EscalationLevel>('LEVEL_1');
  const [assignedOfficerId, setAssignedOfficerId] = useState<string>(
    activeOfficers[0] ? String(activeOfficers[0].id) : '',
  );
  const [submissionDate, setSubmissionDate] = useState(formatLocalDatetimeInput(new Date()));
  const [description, setDescription] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleClear = () => {
    setCustomerName('');
    setCustomerContact('');
    setCustomerEmail('');
    setCategory(COMPLAINT_CATEGORIES[0]);
    setPriority('MEDIUM');
    setEscalationLevel('LEVEL_1');
    setAssignedOfficerId(activeOfficers[0] ? String(activeOfficers[0].id) : '');
    setSubmissionDate(formatLocalDatetimeInput(new Date()));
    setDescription('');
    setError(null);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    if (customerName.trim().length < 2) {
      setError('Customer name is required (min 2 characters).');
      return;
    }
    if (customerContact.trim().length < 7) {
      setError('Please enter a valid customer phone or contact number.');
      return;
    }
    if (description.trim().length < 10) {
      setError('Complaint description must be at least 10 characters.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await api.registerComplaint({
        customerName: customerName.trim(),
        customerContact: customerContact.trim(),
        customerEmail: customerEmail.trim(),
        category,
        description: description.trim(),
        priority,
        escalationLevel,
        assignedOfficerId: assignedOfficerId ? Number(assignedOfficerId) : null,
        submissionDate: new Date(submissionDate).toISOString(),
      });
      handleClear();
      onSuccess(res.workspace, res.complaint.complaintId);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to register complaint.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="max-w-4xl">
      <form
        onSubmit={handleSubmit}
        className="bg-[#17243A] border border-[#26354D] rounded-xl p-6 md:p-8 space-y-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 pb-5 border-b border-[#26354D]">
          <div>
            <h2 className="text-lg font-semibold text-[#F8FAFC]">Register Customer Complaint</h2>
            <p className="text-xs text-[#94A3B8] mt-1">
              Saves record to persistent storage and inserts node at head of Singly Linked List.
            </p>
          </div>
          <div className="text-right">
            <div className="text-[11px] text-[#94A3B8]">Auto-Generated Ticket ID</div>
            <div className="text-sm font-mono font-semibold text-[#3B82F6] tabular-nums">
              {nextComplaintId}
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
              Customer Name *
            </label>
            <input
              type="text"
              required
              value={customerName}
              onChange={(e) => setCustomerName(e.target.value)}
              placeholder="Full name or enterprise account"
              className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#3B82F6]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
              Customer Contact *
            </label>
            <input
              type="text"
              required
              value={customerContact}
              onChange={(e) => setCustomerContact(e.target.value)}
              placeholder="+1-555-0199"
              className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#3B82F6]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
              Customer Email
            </label>
            <input
              type="email"
              value={customerEmail}
              onChange={(e) => setCustomerEmail(e.target.value)}
              placeholder="customer@company.com (optional)"
              className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#3B82F6]"
            />
          </div>

          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
              Complaint Category *
            </label>
            <select
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#3B82F6]"
            >
              {COMPLAINT_CATEGORIES.map((cat) => (
                <option key={cat} value={cat}>
                  {cat}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Priority *</label>
            <select
              value={priority}
              onChange={(e) => setPriority(e.target.value as Priority)}
              className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#3B82F6]"
            >
              {(['LOW', 'MEDIUM', 'HIGH', 'CRITICAL'] as Priority[]).map((p) => (
                <option key={p} value={p}>
                  {PRIORITY_META[p].label} ({PRIORITY_META[p].slaHours}h SLA)
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
              Escalation Level *
            </label>
            <select
              value={escalationLevel}
              onChange={(e) => setEscalationLevel(e.target.value as EscalationLevel)}
              className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#3B82F6]"
            >
              {(['LEVEL_1', 'LEVEL_2', 'LEVEL_3', 'LEVEL_4'] as EscalationLevel[]).map((lvl) => (
                <option key={lvl} value={lvl}>
                  {ESCALATION_META[lvl].label}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
              Assigned Officer
            </label>
            <select
              value={assignedOfficerId}
              onChange={(e) => setAssignedOfficerId(e.target.value)}
              className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#3B82F6]"
            >
              <option value="">Unassigned</option>
              {activeOfficers.map((o) => (
                <option key={o.id} value={o.id}>
                  {o.fullName} — {o.department}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
              Submission Date
            </label>
            <input
              type="datetime-local"
              value={submissionDate}
              onChange={(e) => setSubmissionDate(e.target.value)}
              className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3.5 py-2.5 text-sm text-[#F8FAFC] font-mono tabular-nums focus:outline-none focus:border-[#3B82F6]"
            />
          </div>
        </div>

        <div>
          <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
            Complaint Description *
          </label>
          <textarea
            rows={4}
            required
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            placeholder="Describe the incident, impacted customer workflow, and urgency..."
            className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#3B82F6]"
          />
        </div>

        {error && (
          <div className="text-xs text-[#EF4444] bg-[#EF4444]/10 border border-[#EF4444]/30 rounded-lg px-3.5 py-2.5">
            {error}
          </div>
        )}

        <div className="pt-4 border-t border-[#26354D] flex flex-wrap items-center justify-end gap-3">
          <button
            type="button"
            onClick={onCancel}
            className="px-4 py-2 rounded-lg border border-[#26354D] text-xs font-medium text-[#94A3B8] hover:text-[#F8FAFC] hover:bg-[#1E2E4A] transition-colors cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="button"
            onClick={handleClear}
            className="px-4 py-2 rounded-lg bg-[#1E2E4A] hover:bg-[#263B5E] border border-[#26354D] text-xs font-medium text-[#F8FAFC] transition-colors cursor-pointer"
          >
            Clear Form
          </button>
          <button
            type="submit"
            disabled={submitting}
            className="px-5 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-60 text-xs font-semibold text-white transition-colors cursor-pointer"
          >
            {submitting ? 'Submitting...' : 'Submit Complaint'}
          </button>
        </div>
      </form>
    </div>
  );
}
