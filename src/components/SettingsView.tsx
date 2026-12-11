import React, { useState } from 'react';
import { GitBranch, RefreshCw } from 'lucide-react';
import { ComplaintLinkedList } from '../ds/ComplaintLinkedList';
import { User } from '../types/resolvex';
import { api } from '../lib/api';
import { LinkedListModal } from './LinkedListModal';

export function SettingsView({
  user,
  linkedList,
  onRefreshWorkspace,
  onNotify,
}: {
  user: User;
  linkedList: ComplaintLinkedList;
  onRefreshWorkspace: () => void;
  onNotify: (msg: string, kind: 'success' | 'error' | 'info') => void;
}) {
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');
  const [saving, setSaving] = useState(false);
  const [showInspector, setShowInspector] = useState(false);

  const handlePasswordChange = async (e: React.FormEvent) => {
    e.preventDefault();
    if (newPassword !== confirmPassword) {
      onNotify('New passwords do not match.', 'error');
      return;
    }
    if (newPassword.length < 6) {
      onNotify('New password must be at least 6 characters.', 'error');
      return;
    }

    setSaving(true);
    try {
      await api.changePassword(currentPassword, newPassword);
      setCurrentPassword('');
      setNewPassword('');
      setConfirmPassword('');
      onNotify('Account password updated securely.', 'success');
    } catch (err) {
      onNotify(err instanceof Error ? err.message : 'Password update failed.', 'error');
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 max-w-5xl">
      {/* Data Structure & Workspace Sync */}
      <div className="bg-[#17243A] border border-[#26354D] rounded-xl p-6 space-y-5">
        <div>
          <h2 className="text-base font-semibold text-[#F8FAFC]">
            Data Structure &amp; Workspace Sync
          </h2>
          <p className="text-xs text-[#94A3B8] mt-1">
            Inspect the live Singly Linked List chain or resynchronize in-memory nodes with persistent server storage.
          </p>
        </div>

        <div className="border-t border-[#26354D] pt-4 space-y-2 text-xs">
          <div className="flex justify-between">
            <span className="text-[#94A3B8]">Signed-in Account</span>
            <span className="text-[#F8FAFC] font-medium">
              {user.fullName} ({user.username})
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#94A3B8]">Access Role</span>
            <span className="text-[#3B82F6] font-mono">{user.role}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-[#94A3B8]">Linked List Nodes in Memory</span>
            <span className="text-[#F8FAFC] font-mono tabular-nums">{linkedList.size()}</span>
          </div>
        </div>

        <div className="flex flex-wrap gap-3 pt-2">
          <button
            onClick={onRefreshWorkspace}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#0F172A] hover:bg-[#1E2E4A] border border-[#26354D] text-xs font-medium text-[#F8FAFC] cursor-pointer"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span>Reload Linked List</span>
          </button>
          <button
            onClick={() => setShowInspector(true)}
            className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] text-xs font-semibold text-white cursor-pointer"
          >
            <GitBranch className="w-3.5 h-3.5" />
            <span>Inspect Linked List</span>
          </button>
        </div>
      </div>

      {/* Password Update */}
      <form
        onSubmit={handlePasswordChange}
        className="bg-[#17243A] border border-[#26354D] rounded-xl p-6 space-y-4"
      >
        <div>
          <h2 className="text-base font-semibold text-[#F8FAFC]">Account Security</h2>
          <p className="text-xs text-[#94A3B8] mt-1">
            Update your login password (hashed with scrypt and unique salt).
          </p>
        </div>

        <div>
          <label className="block text-xs text-[#94A3B8] mb-1">Current Password</label>
          <input
            type="password"
            required
            value={currentPassword}
            onChange={(e) => setCurrentPassword(e.target.value)}
            className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3.5 py-2 text-sm text-[#F8FAFC]"
          />
        </div>

        <div>
          <label className="block text-xs text-[#94A3B8] mb-1">New Password (min 6 chars)</label>
          <input
            type="password"
            required
            minLength={6}
            value={newPassword}
            onChange={(e) => setNewPassword(e.target.value)}
            className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3.5 py-2 text-sm text-[#F8FAFC]"
          />
        </div>

        <div>
          <label className="block text-xs text-[#94A3B8] mb-1">Confirm New Password</label>
          <input
            type="password"
            required
            minLength={6}
            value={confirmPassword}
            onChange={(e) => setConfirmPassword(e.target.value)}
            className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3.5 py-2 text-sm text-[#F8FAFC]"
          />
        </div>

        <button
          type="submit"
          disabled={saving}
          className="px-5 py-2.5 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-60 text-xs font-semibold text-white cursor-pointer"
        >
          {saving ? 'Updating...' : 'Update Password'}
        </button>
      </form>

      {showInspector && (
        <LinkedListModal linkedList={linkedList} onClose={() => setShowInspector(false)} />
      )}
    </div>
  );
}
