import React, { useState } from 'react';
import { Eye, EyeOff, ShieldCheck } from 'lucide-react';
import { api } from '../lib/api';
import { User } from '../types/resolvex';

export function LoginView({
  needsSetup,
  onAuthenticated,
}: {
  needsSetup: boolean;
  onAuthenticated: (token: string, user: User) => void;
}) {
  const [setupMode, setSetupMode] = useState(needsSetup);
  const [username, setUsername] = useState('');
  const [password, setPassword] = useState('');
  const [showPass, setShowPass] = useState(false);

  // First-run setup fields
  const [adminUsername, setAdminUsername] = useState('admin');
  const [adminFullName, setAdminFullName] = useState('System Administrator');
  const [adminEmail, setAdminEmail] = useState('admin@resolvex.io');
  const [adminPassword, setAdminPassword] = useState('');
  const [createOfficer, setCreateOfficer] = useState(true);
  const [officerUsername, setOfficerUsername] = useState('officer');
  const [officerPassword, setOfficerPassword] = useState('');

  const [error, setError] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);

  const handleLogin = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.login(username, password);
      onAuthenticated(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Login failed.');
    } finally {
      setSubmitting(false);
    }
  };

  const handleSetup = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setSubmitting(true);
    try {
      const res = await api.setupInitialWorkspace({
        username: adminUsername,
        fullName: adminFullName,
        email: adminEmail,
        password: adminPassword,
        createOfficer,
        officerUsername,
        officerPassword,
      });
      onAuthenticated(res.token, res.user);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Workspace initialization failed.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="min-h-screen bg-[#0B1120] text-[#F8FAFC] grid grid-cols-1 lg:grid-cols-2">
      {/* Left Enterprise Brand Panel */}
      <div className="bg-[#111827] border-b lg:border-b-0 lg:border-r border-[#26354D] p-8 md:p-14 flex flex-col justify-between">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-lg bg-[#3B82F6]/15 border border-[#3B82F6]/40 flex items-center justify-center text-[#3B82F6]">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <span className="text-xl font-bold tracking-tight">ResolveX</span>
        </div>

        <div className="my-12 max-w-lg space-y-6">
          <h1 className="text-3xl md:text-4xl font-bold tracking-tight text-[#F8FAFC] leading-tight">
            Every Complaint Matters. Every Resolution Counts.
          </h1>
          <p className="text-sm md:text-base text-[#94A3B8] leading-relaxed">
            Enterprise complaint escalation platform engineered for high-reliability support teams, SLA tracking, and real-time Singly Linked List ticket routing.
          </p>

          <div className="pt-4 border-t border-[#26354D] grid grid-cols-1 sm:grid-cols-2 gap-5">
            <div>
              <div className="text-sm font-semibold text-[#F8FAFC]">Tiered Escalation Engine</div>
              <p className="text-xs text-[#94A3B8] mt-1">
                L1 Frontline through L4 Executive SLA routing with full audit logs.
              </p>
            </div>
            <div>
              <div className="text-sm font-semibold text-[#F8FAFC]">Singly Linked List Core</div>
              <p className="text-xs text-[#94A3B8] mt-1">
                O(1) head insertion, node traversal inspection, and O(n log n) merge sort.
              </p>
            </div>
          </div>
        </div>

        <div className="text-xs text-[#64748B]">
          Role-Based Access Control · Administrator &amp; Support Officer Workspaces
        </div>
      </div>

      {/* Right Authentication Card */}
      <div className="flex items-center justify-center p-6 md:p-12">
        <div className="w-full max-w-md bg-[#17243A] border border-[#26354D] rounded-xl p-7 md:p-8">
          {setupMode ? (
            <form onSubmit={handleSetup} className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-[#F8FAFC]">Initialize Workspace</h2>
                <p className="text-xs text-[#94A3B8] mt-1">
                  Claim your Administrator credentials to unlock ResolveX. Passwords are hashed with scrypt.
                </p>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                <div>
                  <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Admin Username</label>
                  <input
                    type="text"
                    required
                    value={adminUsername}
                    onChange={(e) => setAdminUsername(e.target.value)}
                    className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3 py-2 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#3B82F6]"
                  />
                </div>
                <div>
                  <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Full Name</label>
                  <input
                    type="text"
                    required
                    value={adminFullName}
                    onChange={(e) => setAdminFullName(e.target.value)}
                    className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3 py-2 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#3B82F6]"
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Admin Email</label>
                <input
                  type="email"
                  required
                  value={adminEmail}
                  onChange={(e) => setAdminEmail(e.target.value)}
                  className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3 py-2 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#3B82F6]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">
                  Admin Password (min 6 chars)
                </label>
                <input
                  type="password"
                  required
                  minLength={6}
                  value={adminPassword}
                  onChange={(e) => setAdminPassword(e.target.value)}
                  placeholder="Choose a strong password"
                  className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3 py-2 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#3B82F6]"
                />
              </div>

              <div className="pt-2 border-t border-[#26354D] space-y-3">
                <label className="flex items-center gap-2 text-xs text-[#94A3B8] cursor-pointer">
                  <input
                    type="checkbox"
                    checked={createOfficer}
                    onChange={(e) => setCreateOfficer(e.target.checked)}
                    className="rounded border-[#26354D] bg-[#0F172A] accent-[#3B82F6]"
                  />
                  <span>Also create a Support Officer account (Aarav Sharma)</span>
                </label>

                {createOfficer && (
                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <input
                      type="text"
                      required
                      value={officerUsername}
                      onChange={(e) => setOfficerUsername(e.target.value)}
                      placeholder="Officer username"
                      className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3 py-2 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#3B82F6]"
                    />
                    <input
                      type="password"
                      required
                      minLength={6}
                      value={officerPassword}
                      onChange={(e) => setOfficerPassword(e.target.value)}
                      placeholder="Officer password"
                      className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3 py-2 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#3B82F6]"
                    />
                  </div>
                )}
              </div>

              {error && (
                <div className="text-xs text-[#EF4444] bg-[#EF4444]/10 border border-[#EF4444]/30 rounded-lg px-3 py-2">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                {submitting ? 'Creating Workspace...' : 'Initialize & Sign In'}
              </button>
            </form>
          ) : (
            <form onSubmit={handleLogin} className="space-y-4">
              <div>
                <h2 className="text-xl font-bold text-[#F8FAFC]">Sign In to ResolveX</h2>
                <p className="text-xs text-[#94A3B8] mt-1">
                  Enter your Administrator or Support Officer credentials.
                </p>
              </div>

              <div>
                <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Username</label>
                <input
                  type="text"
                  required
                  value={username}
                  onChange={(e) => setUsername(e.target.value)}
                  placeholder="e.g. admin or officer"
                  className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg px-3.5 py-2.5 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#3B82F6]"
                />
              </div>

              <div>
                <label className="block text-xs font-medium text-[#94A3B8] mb-1.5">Password</label>
                <div className="relative">
                  <input
                    type={showPass ? 'text' : 'password'}
                    required
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    placeholder="Enter your password"
                    className="w-full bg-[#0F172A] border border-[#26354D] rounded-lg pl-3.5 pr-10 py-2.5 text-sm text-[#F8FAFC] focus:outline-none focus:border-[#3B82F6]"
                  />
                  <button
                    type="button"
                    onClick={() => setShowPass((v) => !v)}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 p-1 text-[#94A3B8] hover:text-[#F8FAFC] cursor-pointer"
                    aria-label={showPass ? 'Hide password' : 'Show password'}
                  >
                    {showPass ? <EyeOff className="w-4 h-4" /> : <Eye className="w-4 h-4" />}
                  </button>
                </div>
              </div>

              {error && (
                <div className="text-xs text-[#EF4444] bg-[#EF4444]/10 border border-[#EF4444]/30 rounded-lg px-3 py-2">
                  {error}
                </div>
              )}

              <button
                type="submit"
                disabled={submitting}
                className="w-full py-2.5 px-4 rounded-lg bg-[#3B82F6] hover:bg-[#2563EB] disabled:opacity-60 text-white text-sm font-semibold transition-colors cursor-pointer"
              >
                {submitting ? 'Authenticating...' : 'Sign In'}
              </button>

              {needsSetup && (
                <button
                  type="button"
                  onClick={() => setSetupMode(true)}
                  className="w-full text-xs text-[#3B82F6] hover:underline cursor-pointer"
                >
                  First time here? Initialize Admin Account
                </button>
              )}
            </form>
          )}
        </div>
      </div>
    </div>
  );
}
