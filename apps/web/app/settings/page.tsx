'use client';

import React, { useEffect, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Newspaper,
  Trophy,
  Wallet,
  Settings,
  LogOut,
  ClipboardList,
  User,
  Lock,
  Mail,
  CreditCard,
  ShieldAlert,
} from 'lucide-react';

import { getAuthToken, getAuthUser, clearAuth, isAdminUser } from '@/lib/auth';

export default function SettingsPage() {
  const router = useRouter();

  // ✅ Admin computed once (no effect)
  const [admin] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    return isAdminUser();
  });

  // ✅ Load initial values once (NO useEffect setState)
  const [displayName, setDisplayName] = useState<string>(() => {
    const u = getAuthUser();
    return u?.name || 'Trader';
  });

  const [email, setEmail] = useState<string>(() => {
    const u = getAuthUser();
    return u?.email || 'unknown@ctx.com';
  });

  // Security inputs (UI only)
  const [currentPassword, setCurrentPassword] = useState('');
  const [newPassword, setNewPassword] = useState('');
  const [confirmPassword, setConfirmPassword] = useState('');

  // UI feedback
  const [saveMsg, setSaveMsg] = useState<string>('');

  // ✅ ONLY redirect check here (NO setState allowed)
  useEffect(() => {
    const token = getAuthToken();
    const user = getAuthUser();

    if (!token || !user?.id) {
      router.push('/login');
    }
  }, [router]);

  const handleLogout = () => {
    clearAuth();
  };

  const handleSave = () => {
    setSaveMsg('');

    if (!displayName.trim()) {
      setSaveMsg('❌ Display name cannot be empty');
      return;
    }

    if (!email.trim()) {
      setSaveMsg('❌ Email cannot be empty');
      return;
    }

    // Password optional validation
    if (newPassword || confirmPassword || currentPassword) {
      if (!currentPassword) {
        setSaveMsg('❌ Enter current password to update security settings');
        return;
      }
      if (newPassword.length < 8) {
        setSaveMsg('❌ New password must be at least 8 characters');
        return;
      }
      if (newPassword !== confirmPassword) {
        setSaveMsg('❌ Passwords do not match');
        return;
      }
    }

    // ✅ Save locally (frontend only)
    const user = getAuthUser();
    if (user) {
      const updatedUser = {
        ...user,
        name: displayName,
        email,
      };
      localStorage.setItem('user', JSON.stringify(updatedUser));
    }

    setSaveMsg('✅ Changes saved (local)');
    setTimeout(() => setSaveMsg(''), 2000);
  };

  return (
    <div className="flex h-screen w-full bg-black text-white font-sans overflow-hidden relative">
      <div
        className="absolute inset-0 z-0 opacity-20 pointer-events-none"
        style={{ backgroundImage: "url('/images/carbon-fiber.png')", backgroundSize: 'cover' }}
      />

      {/* SIDEBAR */}
      <aside className="w-24 flex flex-col items-center py-6 border-r border-white/10 bg-[#0a0a0a]/90 backdrop-blur-md z-20 shrink-0 h-full">
        <Link href="/" className="mb-8">
          <Image src="/images/logo.png" alt="CTX" width={64} height={64} className="w-16 opacity-100 hover:scale-105 transition-transform" />
        </Link>

        <div className="flex flex-col gap-6 flex-1 w-full items-center overflow-y-auto scrollbar-hide">
          <NavItem href="/dashboard" icon={<LayoutDashboard size={24} />} />
          <NavItem href="/news" icon={<Newspaper size={24} />} />
          <NavItem href="/portfolio" icon={<Wallet size={24} />} />
          <NavItem href="/orders" icon={<ClipboardList size={24} />} />
          <NavItem href="/wallet" icon={<CreditCard size={24} />} />
          <NavItem href="/rankings" icon={<Trophy size={24} />} />
          <NavItem href="/settings" icon={<Settings size={24} />} active />
        </div>

        <div className="mt-4 mb-2 flex flex-col items-center gap-6 shrink-0">
          {/* ✅ ADMIN ONLY */}
          {admin && <NavItem href="/admin" icon={<ShieldAlert size={24} />} />}

          <div onClick={handleLogout} className="cursor-pointer hover:text-brand-orange transition-colors" title="Logout">
            <LogOut size={24} className="text-gray-500" />
          </div>
        </div>
      </aside>

      {/* MAIN */}
      <main className="flex-1 flex flex-col items-center justify-center relative z-10 p-6">
        <h1 className="font-agency text-6xl font-bold text-[#FF8A00] tracking-wide mb-6 drop-shadow-lg">
          Settings
        </h1>

        <div className="w-full max-w-2xl bg-[#111] rounded-2xl border border-white/10 shadow-2xl relative flex flex-col max-h-[85vh] overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-gradient-to-r from-transparent via-[#FF8A00] to-transparent opacity-50 shrink-0"></div>

          <div className="p-8 pb-4 shrink-0">
            <h2 className="text-2xl font-bold text-white tracking-wide">Account Settings</h2>
            <p className="text-gray-500 text-xs mt-1">Manage your profile details and security settings.</p>
          </div>

          <div className="flex-1 overflow-y-auto p-8 pt-2 custom-scrollbar">
            <div className="flex flex-col gap-8">
              {saveMsg && (
                <div
                  className={`text-center text-xs font-bold uppercase tracking-widest py-2 rounded-xl border ${
                    saveMsg.includes('✅')
                      ? 'bg-green-500/10 text-green-400 border-green-500/20'
                      : 'bg-red-500/10 text-red-400 border-red-500/20'
                  }`}
                >
                  {saveMsg}
                </div>
              )}

              {/* PROFILE */}
              <div className="space-y-5">
                <h3 className="text-brand-orange font-bold text-xs uppercase tracking-widest border-b border-white/10 pb-2">
                  Profile Details
                </h3>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-gray-500 tracking-wider mb-2">
                      Display Name
                    </label>
                    <div className="relative group">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-white transition-colors">
                        <User size={18} />
                      </div>
                      <input
                        type="text"
                        value={displayName}
                        onChange={(e) => setDisplayName(e.target.value)}
                        className="w-full bg-[#1A1A1A] border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white text-sm font-medium outline-none focus:border-[#FF8A00]/50 focus:bg-[#222] transition-all"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-gray-500 tracking-wider mb-2">
                      Email Address
                    </label>
                    <div className="relative group">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-white transition-colors">
                        <Mail size={18} />
                      </div>
                      <input
                        type="email"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        className="w-full bg-[#1A1A1A] border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white text-sm font-medium outline-none focus:border-[#FF8A00]/50 focus:bg-[#222] transition-all"
                      />
                    </div>
                  </div>
                </div>
              </div>

              {/* SECURITY */}
              <div className="space-y-5">
                <h3 className="text-brand-orange font-bold text-xs uppercase tracking-widest border-b border-white/10 pb-2">
                  Security
                </h3>

                <div>
                  <label className="block text-[10px] uppercase font-bold text-gray-500 tracking-wider mb-2">
                    Current Password
                  </label>
                  <div className="relative group">
                    <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-white transition-colors">
                      <Lock size={18} />
                    </div>
                    <input
                      type="password"
                      placeholder="Enter current password to save changes"
                      value={currentPassword}
                      onChange={(e) => setCurrentPassword(e.target.value)}
                      className="w-full bg-[#1A1A1A] border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white text-sm font-medium outline-none focus:border-[#FF8A00]/50 focus:bg-[#222] transition-all placeholder-gray-600"
                    />
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-5">
                  <div>
                    <label className="block text-[10px] uppercase font-bold text-gray-500 tracking-wider mb-2">
                      New Password
                    </label>
                    <div className="relative group">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-white transition-colors">
                        <Lock size={18} />
                      </div>
                      <input
                        type="password"
                        placeholder="Min 8 characters"
                        value={newPassword}
                        onChange={(e) => setNewPassword(e.target.value)}
                        className="w-full bg-[#1A1A1A] border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white text-sm font-medium outline-none focus:border-[#FF8A00]/50 focus:bg-[#222] transition-all placeholder-gray-600"
                      />
                    </div>
                  </div>

                  <div>
                    <label className="block text-[10px] uppercase font-bold text-gray-500 tracking-wider mb-2">
                      Confirm New Password
                    </label>
                    <div className="relative group">
                      <div className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-500 group-focus-within:text-white transition-colors">
                        <Lock size={18} />
                      </div>
                      <input
                        type="password"
                        placeholder="Re-enter new password"
                        value={confirmPassword}
                        onChange={(e) => setConfirmPassword(e.target.value)}
                        className="w-full bg-[#1A1A1A] border border-white/10 rounded-xl py-3 pl-12 pr-4 text-white text-sm font-medium outline-none focus:border-[#FF8A00]/50 focus:bg-[#222] transition-all placeholder-gray-600"
                      />
                    </div>
                  </div>
                </div>
              </div>

              <button
                onClick={handleSave}
                className="w-full bg-[#FF8A00] hover:bg-[#ff9f43] text-black font-agency text-xl font-bold tracking-wider py-4 rounded-xl shadow-lg transition-all hover:shadow-[0_0_20px_rgba(255,138,0,0.3)] mt-2"
              >
                Save Changes
              </button>
            </div>
          </div>
        </div>
      </main>

      <style jsx global>{`
        .custom-scrollbar::-webkit-scrollbar {
          display: none;
        }
        .custom-scrollbar {
          -ms-overflow-style: none;
          scrollbar-width: none;
        }
      `}</style>
    </div>
  );
}

function NavItem({ icon, active = false, href }: { icon: React.ReactNode; active?: boolean; href: string }) {
  return (
    <Link href={href}>
      <div
        className={`cursor-pointer p-3 rounded-xl transition-all duration-300 group ${
          active ? 'bg-white/5 border border-white/10 shadow-[0_0_15px_rgba(255,138,0,0.15)]' : 'hover:bg-white/5'
        }`}
      >
        <div className={`${active ? 'text-brand-orange' : 'text-gray-500 group-hover:text-gray-300'}`}>{icon}</div>
      </div>
    </Link>
  );
}
