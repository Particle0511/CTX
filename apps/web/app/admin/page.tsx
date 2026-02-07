'use client';

import React, { useEffect, useMemo, useState } from 'react';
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
  Search,
  TrendingDown,
  TrendingUp,
  RefreshCw,
  ShieldAlert,
  CreditCard,
  ArrowLeft,
  CheckCircle2,
  XCircle,
  Loader2,
} from 'lucide-react';

import { getAuthToken, getAuthUser, clearAuth } from '@/lib/auth';

type AdminAction = 'CRASH' | 'PUMP' | 'RESET' | 'TOGGLE';
type MarketStatus = 'LIVE' | 'HALTED';

type JsonRecord = Record<string, unknown>;

type AdminApiResult =
  | { ok: true; data: unknown }
  | { ok: false; message: string };

type ToastType = 'success' | 'error' | 'info';

interface ToastState {
  show: boolean;
  type: ToastType;
  title: string;
  message?: string;
}

export default function AdminPage() {
  const router = useRouter();
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

  // ✅ hydration fix: render only after client mounted
  const [mounted, setMounted] = useState(false);

  // ✅ auth state (ONLY set after mounted)
  const [token, setToken] = useState<string | null>(null);
  const [role, setRole] = useState<string | undefined>(undefined);
  const [email, setEmail] = useState<string | undefined>(undefined);

  useEffect(() => {
    setMounted(true);

    const t = getAuthToken();
    const u = getAuthUser();

    setToken(t);
    setRole(u?.role);
    setEmail(u?.email);
  }, []);

  const isGuest = useMemo(() => !token, [token]);

  const isAdmin = useMemo(() => {
    if (!token) return false;
    return role === 'ADMIN' || email === 'admin@ctx.com';
  }, [token, role, email]);

  // ✅ Redirect logic after mounted
  useEffect(() => {
    if (!mounted) return;

    if (isGuest) {
      router.push('/login');
      return;
    }

    if (!isAdmin) {
      router.push('/dashboard');
    }
  }, [mounted, isGuest, isAdmin, router]);

  const [marketStatus, setMarketStatus] = useState<MarketStatus>('LIVE');
  const [loadingAction, setLoadingAction] = useState<AdminAction | null>(null);

  const [toast, setToast] = useState<ToastState>({
    show: false,
    type: 'info',
    title: '',
    message: '',
  });

  const showToast = (type: ToastType, title: string, message?: string) => {
    setToast({ show: true, type, title, message });

    setTimeout(() => {
      setToast((prev) => ({ ...prev, show: false }));
    }, 2500);
  };

  const authHeaders = useMemo(() => {
    return token ? { Authorization: `Bearer ${token}` } : undefined;
  }, [token]);

  const handleLogout = () => clearAuth();

  const callAdminAPI = async (endpoint: string, body?: JsonRecord): Promise<AdminApiResult> => {
    const res = await fetch(`${API_URL}${endpoint}`, {
      method: 'POST',
      headers: {
        ...(authHeaders || {}),
        'Content-Type': 'application/json',
      },
      body: body ? JSON.stringify(body) : undefined,
      cache: 'no-store',
    });

    if (res.status === 401) {
      clearAuth();
      return { ok: false, message: 'Session expired. Please login again.' };
    }

    let data: unknown = null;
    try {
      data = await res.json();
    } catch {
      data = null;
    }

    if (!res.ok) {
      const msg =
        data && typeof data === 'object' && 'message' in data
          ? String((data as { message?: unknown }).message || 'Action failed')
          : 'Action failed';

      return { ok: false, message: msg };
    }

    return { ok: true, data };
  };

  const triggerCrash = async () => {
    try {
      setLoadingAction('CRASH');
      const result = await callAdminAPI('/admin/crash', { percentage: 50 });

      if (!result.ok) {
        showToast('error', 'Crash Failed', result.message);
        return;
      }

      showToast('success', 'Market Crash Triggered', 'All assets dropped by -50%');
    } catch (e) {
      console.error(e);
      showToast('error', 'Crash Failed', 'Unexpected error occurred');
    } finally {
      setLoadingAction(null);
    }
  };

  const triggerPump = async () => {
    try {
      setLoadingAction('PUMP');
      const result = await callAdminAPI('/admin/pump', { percentage: 50 });

      if (!result.ok) {
        showToast('error', 'Pump Failed', result.message);
        return;
      }

      showToast('success', 'Market Pump Triggered', 'All assets increased by +50%');
    } catch (e) {
      console.error(e);
      showToast('error', 'Pump Failed', 'Unexpected error occurred');
    } finally {
      setLoadingAction(null);
    }
  };

  const resetMarket = async () => {
    try {
      setLoadingAction('RESET');
      const result = await callAdminAPI('/admin/reset');

      if (!result.ok) {
        showToast('error', 'Reset Failed', result.message);
        return;
      }

      showToast('success', 'Market Reset Done', 'All assets returned to base price');
    } catch (e) {
      console.error(e);
      showToast('error', 'Reset Failed', 'Unexpected error occurred');
    } finally {
      setLoadingAction(null);
    }
  };

  const toggleMarketStatus = async () => {
    try {
      setLoadingAction('TOGGLE');
      setMarketStatus((prev) => (prev === 'LIVE' ? 'HALTED' : 'LIVE'));
      showToast('info', 'Status Updated', 'Global market status changed');
    } finally {
      setLoadingAction(null);
    }
  };

  // ✅ IMPORTANT: initial render stable (same for server + client)
  if (!mounted) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-black text-gray-400 font-mono">
        Loading admin...
      </div>
    );
  }

  if (isGuest || !isAdmin) {
    return (
      <div className="h-screen w-full flex items-center justify-center bg-black text-gray-400 font-mono">
        Verifying admin access...
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full bg-black text-white font-sans overflow-hidden relative">
      <div
        className="absolute inset-0 z-0 opacity-20 pointer-events-none"
        style={{ backgroundImage: "url('/images/carbon-fiber.png')", backgroundSize: 'cover' }}
      />

      {/* ✅ PREMIUM TOAST */}
      <div
        className={`fixed top-6 right-6 z-[999] transition-all duration-300 ${
          toast.show ? 'opacity-100 translate-y-0' : 'opacity-0 -translate-y-2 pointer-events-none'
        }`}
      >
        <div className="min-w-[320px] max-w-[420px] bg-[#0f0f0f] border border-white/10 rounded-2xl shadow-2xl p-4 backdrop-blur-md">
          <div className="flex items-start gap-3">
            <div
              className={`w-10 h-10 rounded-xl flex items-center justify-center shrink-0 ${
                toast.type === 'success'
                  ? 'bg-[#00FF00]/10 border border-[#00FF00]/30'
                  : toast.type === 'error'
                  ? 'bg-[#FF3B30]/10 border border-[#FF3B30]/30'
                  : 'bg-[#FF8A00]/10 border border-[#FF8A00]/30'
              }`}
            >
              {toast.type === 'success' ? (
                <CheckCircle2 className="text-[#00FF00]" />
              ) : toast.type === 'error' ? (
                <XCircle className="text-[#FF3B30]" />
              ) : (
                <ShieldAlert className="text-[#FF8A00]" />
              )}
            </div>

            <div className="flex-1">
              <div className="font-agency text-lg tracking-wide">{toast.title}</div>
              {toast.message && <div className="text-xs text-gray-400 font-mono mt-1">{toast.message}</div>}
            </div>
          </div>
        </div>
      </div>

      {/* SIDEBAR */}
      <aside className="w-24 flex flex-col items-center py-6 border-r border-white/10 bg-[#0a0a0a]/90 backdrop-blur-md z-20 shrink-0 h-full">
        <Link href="/" className="mb-8">
          <Image
            src="/images/logo.png"
            alt="CTX"
            width={64}
            height={64}
            className="w-16 opacity-100 hover:scale-105 transition-transform"
          />
        </Link>

        <div className="flex flex-col gap-6 flex-1 w-full items-center overflow-y-auto scrollbar-hide">
          <NavItem href="/dashboard" icon={<LayoutDashboard size={24} />} />
          <NavItem href="/news" icon={<Newspaper size={24} />} />
          <NavItem href="/portfolio" icon={<Wallet size={24} />} />
          <NavItem href="/orders" icon={<ClipboardList size={24} />} />
          <NavItem href="/wallet" icon={<CreditCard size={24} />} />
          <NavItem href="/rankings" icon={<Trophy size={24} />} />
          <NavItem href="/settings" icon={<Settings size={24} />} />
        </div>

        <div className="mt-4 mb-2 flex flex-col items-center gap-6 shrink-0">
          <NavItem href="/admin" icon={<ShieldAlert size={24} />} active />
          <div
            onClick={handleLogout}
            className="cursor-pointer hover:text-brand-orange transition-colors"
            title="Logout"
          >
            <LogOut size={24} className="text-gray-500" />
          </div>
        </div>
      </aside>

      {/* MAIN */}
      <main className="flex-1 flex flex-col relative z-10 overflow-hidden">
        <header className="h-16 flex items-center justify-between px-8 border-b border-white/5 bg-black/40 backdrop-blur-sm shrink-0">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.push('/dashboard')}
              className="w-10 h-10 rounded-full bg-brand-orange/20 border border-brand-orange/50 flex items-center justify-center hover:bg-brand-orange/30 transition-all"
              title="Back"
            >
              <ArrowLeft size={18} className="text-brand-orange" />
            </button>

            <div className="relative w-[400px]">
              <Search className="absolute left-4 top-2.5 text-gray-500" size={18} />
              <input
                type="text"
                placeholder="Search admin commands..."
                className="w-full bg-[#1E1E1E] rounded-full py-1.5 pl-12 pr-4 text-sm text-white placeholder-gray-500 outline-none border border-white/10 focus:border-brand-orange/50 transition-all"
              />
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right">
              <div className="font-agency text-lg tracking-wide text-[#FF3B30]">ADMINISTRATOR</div>
              <div className="text-xs text-gray-500 font-mono">System Level Access</div>
            </div>
            <div className="w-10 h-10 rounded-full bg-[#FF3B30]/20 border border-[#FF3B30]/50 flex items-center justify-center">
              <ShieldAlert size={20} className="text-[#FF3B30]" />
            </div>
          </div>
        </header>

        <div className="flex-1 p-8 flex flex-col items-center justify-center gap-6">
          <div className="text-center mb-2">
            <h1 className="font-agency text-6xl font-bold text-[#FF8A00] tracking-wide mb-2 drop-shadow-lg">
              MARKET CONTROL CENTER
            </h1>
            <p className="text-gray-500 text-xs tracking-widest uppercase">
              Execute High-Level Market Overrides
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6 w-full max-w-5xl">
            {/* CRASH */}
            <div className="group relative bg-[#111] rounded-2xl border border-white/10 p-6 flex flex-col items-center justify-between shadow-2xl hover:border-[#FF3B30]/50 transition-all duration-300 overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1 bg-[#FF3B30] opacity-50 group-hover:opacity-100 transition-opacity" />
              <div className="flex-1 flex flex-col items-center justify-center gap-4 mb-4">
                <div className="w-16 h-16 rounded-full bg-[#FF3B30]/10 flex items-center justify-center group-hover:bg-[#FF3B30]/20 transition-colors">
                  <TrendingDown size={32} className="text-[#FF3B30]" />
                </div>
                <div className="text-center">
                  <h2 className="text-2xl font-bold text-white mb-1">Market Crash</h2>
                  <p className="text-gray-500 text-[10px] px-2 leading-relaxed">
                    Drops all prices by <span className="text-[#FF3B30] font-bold">50%</span>
                  </p>
                </div>
              </div>

              <button
                onClick={triggerCrash}
                disabled={loadingAction !== null}
                className={`w-full font-agency text-xl font-bold py-3 rounded-lg transition-all tracking-widest uppercase flex items-center justify-center gap-2 ${
                  loadingAction === 'CRASH'
                    ? 'bg-[#FF3B30]/40 text-white/70 cursor-not-allowed'
                    : 'bg-[#FF3B30] hover:bg-red-600 text-white shadow-[0_0_15px_rgba(255,59,48,0.3)] hover:shadow-[0_0_25px_rgba(255,59,48,0.5)]'
                }`}
              >
                {loadingAction === 'CRASH' && <Loader2 className="animate-spin" size={18} />}
                {loadingAction === 'CRASH' ? 'EXECUTING...' : 'TRIGGER CRASH'}
              </button>
            </div>

            {/* PUMP */}
            <div className="group relative bg-[#111] rounded-2xl border border-white/10 p-6 flex flex-col items-center justify-between shadow-2xl hover:border-[#00FF00]/50 transition-all duration-300 overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1 bg-[#00FF00] opacity-50 group-hover:opacity-100 transition-opacity" />
              <div className="flex-1 flex flex-col items-center justify-center gap-4 mb-4">
                <div className="w-16 h-16 rounded-full bg-[#00FF00]/10 flex items-center justify-center group-hover:bg-[#00FF00]/20 transition-colors">
                  <TrendingUp size={32} className="text-[#00FF00]" />
                </div>
                <div className="text-center">
                  <h2 className="text-2xl font-bold text-white mb-1">Market Pump</h2>
                  <p className="text-gray-500 text-[10px] px-2 leading-relaxed">
                    Raises all prices by <span className="text-[#00FF00] font-bold">50%</span>
                  </p>
                </div>
              </div>

              <button
                onClick={triggerPump}
                disabled={loadingAction !== null}
                className={`w-full font-agency text-xl font-bold py-3 rounded-lg transition-all tracking-widest uppercase flex items-center justify-center gap-2 ${
                  loadingAction === 'PUMP'
                    ? 'bg-[#00FF00]/20 text-white/70 cursor-not-allowed'
                    : 'bg-[#00FF00] hover:bg-green-500 text-black shadow-[0_0_15px_rgba(0,255,0,0.3)] hover:shadow-[0_0_25px_rgba(0,255,0,0.5)]'
                }`}
              >
                {loadingAction === 'PUMP' && <Loader2 className="animate-spin" size={18} />}
                {loadingAction === 'PUMP' ? 'EXECUTING...' : 'TRIGGER PUMP'}
              </button>
            </div>

            {/* RESET */}
            <div className="group relative bg-[#111] rounded-2xl border border-white/10 p-6 flex flex-col items-center justify-between shadow-2xl hover:border-[#0099FF]/50 transition-all duration-300 overflow-hidden">
              <div className="absolute top-0 left-0 w-full h-1 bg-[#0099FF] opacity-50 group-hover:opacity-100 transition-opacity" />
              <div className="flex-1 flex flex-col items-center justify-center gap-4 mb-4">
                <div className="w-16 h-16 rounded-full bg-[#0099FF]/10 flex items-center justify-center group-hover:bg-[#0099FF]/20 transition-colors">
                  <RefreshCw size={32} className="text-[#0099FF]" />
                </div>
                <div className="text-center">
                  <h2 className="text-2xl font-bold text-white mb-1">Market Reset</h2>
                  <p className="text-gray-500 text-[10px] px-2 leading-relaxed">
                    Resets all assets back to <span className="text-[#0099FF] font-bold">$100</span>
                  </p>
                </div>
              </div>

              <button
                onClick={resetMarket}
                disabled={loadingAction !== null}
                className={`w-full font-agency text-xl font-bold py-3 rounded-lg transition-all tracking-widest uppercase flex items-center justify-center gap-2 ${
                  loadingAction === 'RESET'
                    ? 'bg-[#0099FF]/40 text-white/70 cursor-not-allowed'
                    : 'bg-[#0099FF] hover:bg-blue-500 text-white shadow-[0_0_15px_rgba(0,153,255,0.3)] hover:shadow-[0_0_25px_rgba(0,153,255,0.5)]'
                }`}
              >
                {loadingAction === 'RESET' && <Loader2 className="animate-spin" size={18} />}
                {loadingAction === 'RESET' ? 'EXECUTING...' : 'RESET MARKET'}
              </button>
            </div>
          </div>
        </div>

        <div className="h-10 bg-[#0a0a0a] border-t border-white/10 flex items-center justify-between px-8 shrink-0">
          <div className="flex items-center gap-4">
            <span className="text-xs text-gray-500 font-mono uppercase tracking-widest">Global Status:</span>
            <div className="flex items-center gap-2 bg-[#1E1E1E] px-3 py-1 rounded-full border border-white/5">
              <div
                className={`w-2 h-2 rounded-full ${
                  marketStatus === 'LIVE' ? 'bg-[#00FF00] animate-pulse' : 'bg-[#FF3B30]'
                }`}
              />
              <span
                className={`font-bold text-xs ${
                  marketStatus === 'LIVE' ? 'text-[#00FF00]' : 'text-[#FF3B30]'
                }`}
              >
                {marketStatus}
              </span>
            </div>
          </div>

          <button
            onClick={toggleMarketStatus}
            disabled={loadingAction !== null}
            className="text-[10px] text-gray-600 hover:text-white transition-colors font-mono underline disabled:opacity-60"
          >
            [{loadingAction === 'TOGGLE' ? 'UPDATING...' : 'TOGGLE STATUS'}]
          </button>
        </div>
      </main>

      <style jsx global>{`
        .scrollbar-hide::-webkit-scrollbar {
          display: none;
        }
        .scrollbar-hide {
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
