import React, { useState } from 'react';
import { Plus, UserPlus, X } from 'lucide-react';
import { ESCALATION_META, EscalationLevel, Officer, Role } from '../types/resolvex';
import { api, WorkspacePayload } from '../lib/api';
import { EscalationText } from './StatusIndicator';

export function OfficersView({
  officers,
  isAdmin,
  onWorkspaceUpdated,
  onNotify,
}: {
  officers: Officer[];
  isAdmin: boolean;
  onWorkspaceUpdated: (w: WorkspacePayload) => void;
  onNotify: (msg: string, kind: 'success' | 'error' | 'info') => void;
}) {
  const [editingOfficer, setEditingOfficer] = useState<Officer | null>(null);
  const [creatingOfficer, setCreatingOfficer] = useState(false);
  const [loginOfficer, setLoginOfficer] = useState<Officer | null>(null);

  const handleToggleActive = async (officer: Officer) => {
    try {
      const res = await api.toggleOfficer(officer.id);
      onWorkspaceUpdated(res.workspace);
      onNotify(`${officer.fullName} marked ${officer.active ? 'Inactive' : 'Active'}.`, 'info');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Status update failed.', 'error');
    }
  };

  return (
    <div className="space-y-5">
      <div className="bg-[#17243A] border border-[#26354D] rounded-xl p-5 flex flex-wrap items-center justify-between gap-4">
        <div>
          <h2 className="text-base font-semibold text-[#F8FAFC]">
            Support Officers &amp; Escalation Specialists
          </h2>
          <p className="text-xs text-[#94A3B8] mt-0.5">
            Track real-time officer workload, escalation clearance tiers, and active status.
          </p>
        </div>

        {isAdmin && (
          <button
            onClick={() => setCreatingOfficer(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-semibold text-white transition-colors whitespace-nowrap shrink-0 cursor-pointer"
          >
            <Plus className="w-3.5 h-3.5" />
            <span>Add Officer</span>
          </button>
        )}
      </div>

      <div className="bg-[#17243A] border border-[#26354D] rounded-xl overflow-hidden">
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-[#111827] border-b border-[#26354D] text-[11px] font-medium text-[#94A3B8]">
                <th className="py-3 px-4">Code</th>
                <th className="py-3 px-4">Officer</th>
                <th className="py-3 px-4">Department</th>
                <th className="py-3 px-4">Specialization</th>
                <th className="py-3 px-4">Max Clearance</th>
                <th className="py-3 px-4 text-right">Active</th>
                <th className="py-3 px-4 text-right">Resolved</th>
                <th className="py-3 px-4">Status</th>
                {isAdmin && <th className="py-3 px-4 text-right">Manage</th>}
              </tr>
            </thead>
            <tbody className="divide-y divide-[#26354D] text-xs">
              {officers.map((o) => (
                <tr key={o.id} className="hover:bg-[#1E2E4A]/70 transition-colors">
                  <td className="py-3 px-4 font-mono text-[#3B82F6] tabular-nums whitespace-nowrap">
                    {o.officerCode}
                  </td>
                  <td className="py-3 px-4">
                    <div className="font-medium text-[#F8FAFC]">{o.fullName}</div>
                    <div className="text-[11px] text-[#94A3B8]">{o.email} · {o.phone}</div>
                  </td>
                  <td className="py-3 px-4 text-[#F8FAFC] whitespace-nowrap">{o.department}</td>
                  <td className="py-3 px-4 text-[#94A3B8]">{o.specialization}</td>
                  <td className="py-3 px-4">
                    <EscalationText level={o.maxEscalationLevel} />
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-[#F8FAFC]">
                    {o.activeAssignedCount}
                  </td>
                  <td className="py-3 px-4 text-right font-mono tabular-nums text-[#10B981]">
                    {o.resolvedCount}
                  </td>
                  <td className="py-3 px-4">
                    <span className={o.active ? 'text-[#10B981] font-medium' : 'text-[#94A3B8]'}>
                      {o.active ? 'Active' : 'Inactive'}
                    </span>
                  </td>
                  {isAdmin && (
                    <td className="py-3 px-4 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-2">
                        <button
                          onClick={() => setEditingOfficer(o)}
                          className="px-2.5 py-1 rounded border border-[#26354D] bg-[#0F172A] hover:bg-[#1E2E4A] text-[11px] text-[#F8FAFC] cursor-pointer"
                        >
                          Edit
                        </button>
                        <button
                          onClick={() => setLoginOfficer(o)}
                          className="inline-flex items-center gap-1 px-2.5 py-1 rounded border border-[#26354D] bg-[#0F172A] hover:bg-[#1E2E4A] text-[11px] text-[#3B82F6] cursor-pointer"
                        >
                          <UserPlus className="w-3 h-3" />
                          <span>Login</span>
                        </button>
                        <button
                          onClick={() => handleToggleActive(o)}
                          className="px-2.5 py-1 rounded border border-[#26354D] bg-[#0F172A] hover:bg-[#1E2E4A] text-[11px] text-[#94A3B8] cursor-pointer"
                        >
                          {o.active ? 'Disable' : 'Enable'}
                        </button>
                      </div>
                    </td>
                  )}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      {(creatingOfficer || editingOfficer) && (
        <OfficerFormModal
          existing={editingOfficer}
          onClose={() => {
            setCreatingOfficer(false);
            setEditingOfficer(null);
          }}
          onSaved={(w, msg) => {
            setCreatingOfficer(false);
            setEditingOfficer(null);
            onWorkspaceUpdated(w);
            onNotify(msg, 'success');
          }}
        />
      )}

      {loginOfficer && (
        <ProvisionLoginModal
          officer={loginOfficer}
          onClose={() => setLoginOfficer(null)}
          onCreated={(username) => {
            setLoginOfficer(null);
            onNotify(`Provisioned login '${username}' for ${loginOfficer.fullName}.`, 'success');
          }}
        />
      )}
    </div>
  );
}

function OfficerFormModal({
  existing,
  onClose,
  onSaved,
}: {
  existing: Officer | null;
  onClose: () => void;
  onSaved: (w: WorkspacePayload, msg: string) => void;
}) {
  const [fullName, setFullName] = useState(existing?.fullName ?? '');
  const [email, setEmail] = useState(existing?.email ?? '');
  const [phone, setPhone] = useState(existing?.phone ?? '');
  const [department, setDepartment] = useState(existing?.department ?? 'Technical Support');
  const [specialization, setSpecialization] = useState(existing?.specialization ?? '');
  const [maxLevel, setMaxLevel] = useState<EscalationLevel>(existing?.maxEscalationLevel ?? 'LEVEL_2');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      if (existing) {
        const res = await api.updateOfficer(existing.id, {
          fullName,
          email,
          phone,
          department,
          specialization,
          maxEscalationLevel: maxLevel,
        });
        onSaved(res.workspace, `Updated profile for ${fullName}.`);
      } else {
        const res = await api.createOfficer({
          fullName,
          email,
          phone,
          department,
          specialization,
          maxEscalationLevel: maxLevel,
        });
        onSaved(res.workspace, `Added officer ${fullName}.`);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Save failed.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-[#111827] border border-[#26354D] rounded-xl w-full max-w-md p-6 space-y-4"
      >
        <div className="flex items-center justify-between border-b border-[#26354D] pb-3">
          <h3 className="text-base font-semibold text-[#F8FAFC]">
            {existing ? `Edit Officer · ${existing.officerCode}` : 'Add Support Officer'}
          </h3>
          <button type="button" onClick={onClose} className="text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Full Name *</label>
            <input
              type="text"
              required
              value={fullName}
              onChange={(e) => setFullName(e.target.value)}
              className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3 py-2 text-sm text-[#F8FAFC]"
            />
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Email *</label>
              <input
                type="email"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3 py-2 text-sm text-[#F8FAFC]"
              />
            </div>
            <div>
              <label className="block text-xs text-[#94A3B8] mb-1">Phone *</label>
              <input
                type="text"
                required
                value={phone}
                onChange={(e) => setPhone(e.target.value)}
                className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3 py-2 text-sm text-[#F8FAFC]"
              />
            </div>
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Department *</label>
            <input
              type="text"
              required
              value={department}
              onChange={(e) => setDepartment(e.target.value)}
              className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3 py-2 text-sm text-[#F8FAFC]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Specialization *</label>
            <input
              type="text"
              required
              value={specialization}
              onChange={(e) => setSpecialization(e.target.value)}
              className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3 py-2 text-sm text-[#F8FAFC]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Max Escalation Tier</label>
            <select
              value={maxLevel}
              onChange={(e) => setMaxLevel(e.target.value as EscalationLevel)}
              className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3 py-2 text-sm text-[#F8FAFC]"
            >
              {(['LEVEL_1', 'LEVEL_2', 'LEVEL_3', 'LEVEL_4'] as EscalationLevel[]).map((l) => (
                <option key={l} value={l}>
                  {ESCALATION_META[l].label}
                </option>
              ))}
            </select>
          </div>
        </div>

        {error && <div className="text-xs text-[#EF4444]">{error}</div>}

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#26354D] text-xs font-medium text-[#94A3B8] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-semibold text-white cursor-pointer"
          >
            {saving ? 'Saving...' : 'Save Officer'}
          </button>
        </div>
      </form>
    </div>
  );
}

function ProvisionLoginModal({
  officer,
  onClose,
  onCreated,
}: {
  officer: Officer;
  onClose: () => void;
  onCreated: (username: string) => void;
}) {
  const [username, setUsername] = useState(officer.fullName.toLowerCase().replace(/\s+/g, '.'));
  const [role, setRole] = useState<Role>('OFFICER');
  const [password, setPassword] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [saving, setSaving] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSaving(true);
    try {
      await api.createUserAccount({
        username,
        fullName: officer.fullName,
        email: officer.email,
        password,
        role,
        officerId: officer.id,
      });
      onCreated(username);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to create login.');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 bg-black/70 flex items-center justify-center p-4">
      <form
        onSubmit={handleSubmit}
        className="bg-[#111827] border border-[#26354D] rounded-xl w-full max-w-md p-6 space-y-4"
      >
        <div className="flex items-center justify-between border-b border-[#26354D] pb-3">
          <h3 className="text-base font-semibold text-[#F8FAFC]">Provision Login · {officer.fullName}</h3>
          <button type="button" onClick={onClose} className="text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer">
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="space-y-3">
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Username *</label>
            <input
              type="text"
              required
              value={username}
              onChange={(e) => setUsername(e.target.value)}
              className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3 py-2 text-sm text-[#F8FAFC]"
            />
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Role</label>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as Role)}
              className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3 py-2 text-sm text-[#F8FAFC]"
            >
              <option value="OFFICER">Support Officer</option>
              <option value="ADMIN">Administrator</option>
            </select>
          </div>
          <div>
            <label className="block text-xs text-[#94A3B8] mb-1">Password (min 6 chars) *</label>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3 py-2 text-sm text-[#F8FAFC]"
            />
          </div>
        </div>

        {error && <div className="text-xs text-[#EF4444]">{error}</div>}

        <div className="flex justify-end gap-3 pt-2">
          <button
            type="button"
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-[#26354D] text-xs font-medium text-[#94A3B8] cursor-pointer"
          >
            Cancel
          </button>
          <button
            type="submit"
            disabled={saving}
            className="px-4 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-semibold text-white cursor-pointer"
          >
            {saving ? 'Creating...' : 'Create Credentials'}
          </button>
        </div>
      </form>
    </div>
  );
}
