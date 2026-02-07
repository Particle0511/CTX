'use client';

import React, { useState, useEffect } from 'react';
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
  CreditCard,
  Building2,
  Download,
  Upload,
  ShieldAlert,
} from 'lucide-react';

import { getAuthToken, getAuthUser, clearAuth, isAdminUser } from '@/lib/auth';

export default function WalletPage() {
  const router = useRouter();
  const [mode, setMode] = useState<'DEPOSIT' | 'WITHDRAW'>('DEPOSIT');
  const [amount, setAmount] = useState('');
  const [balance, setBalance] = useState(0);
  const [loading, setLoading] = useState(false);

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

  // ✅ REAL Fetch Balance from Backend
  const fetchBalance = async () => {
    const token = getAuthToken();
    const user = getAuthUser();

    if (!token || !user?.id) {
      router.push('/login');
      return;
    }

    try {
      const res = await fetch(`${API_URL}/market/balance/${user.id}`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });

      if (res.status === 401) {
        clearAuth();
        return;
      }

      const data = await res.json();
      setBalance(Number(data?.balance || 0));
    } catch (e) {
      console.error('Wallet Balance Error:', e);
    }
  };

  // ✅ Fetch Balance on page load
  useEffect(() => {
    fetchBalance();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  // ✅ REAL Deposit/Withdraw (DB update)
  const handleTransaction = async () => {
    const token = getAuthToken();
    const user = getAuthUser();

    if (!token || !user?.id) {
      router.push('/login');
      return;
    }

    const amt = Number(amount || 0);

    if (!amt || amt <= 0) return;

    if (mode === 'WITHDRAW' && amt > balance) {
      alert('❌ Insufficient funds');
      return;
    }

    setLoading(true);

    try {
      const endpoint = mode === 'DEPOSIT' ? '/market/deposit' : '/market/withdraw';

      const res = await fetch(`${API_URL}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ amount: amt }),
      });

      if (res.status === 401) {
        clearAuth();
        return;
      }

      const data = await res.json();

      if (!res.ok) {
        alert(data?.message || '❌ Transaction failed');
        return;
      }

      // ✅ Refresh balance after transaction
      await fetchBalance();

      // ✅ Reset input
      setAmount('');
    } catch (e) {
      console.error('Wallet Transaction Error:', e);
      alert('❌ Transaction failed');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex h-screen w-full bg-black text-white font-sans overflow-hidden relative">
      <div
        className="absolute inset-0 z-0 opacity-100 pointer-events-none"
        style={{ backgroundImage: "url('/images/carbon-fiber.png')", backgroundSize: 'cover' }}
      />

      <aside className="w-24 flex flex-col items-center py-6 border-r border-white/10 bg-[#0a0a0a]/90 backdrop-blur-md z-20 shrink-0 h-full">
        <Link href="/" className="mb-8">
          <Image src="/images/logo.png" alt="CTX" width={64} height={64} className="w-16 hover:scale-105 transition-transform" />
        </Link>

        <div className="flex flex-col gap-6 flex-1 w-full items-center overflow-y-auto scrollbar-hide">
          <NavItem href="/dashboard" icon={<LayoutDashboard size={24} />} />
          <NavItem href="/news" icon={<Newspaper size={24} />} />
          <NavItem href="/portfolio" icon={<Wallet size={24} />} />
          <NavItem href="/orders" icon={<ClipboardList size={24} />} />
          <NavItem href="/wallet" icon={<CreditCard size={24} />} active />
          <NavItem href="/rankings" icon={<Trophy size={24} />} />
          <NavItem href="/settings" icon={<Settings size={24} />} />
        </div>

        <div className="mt-4 mb-2 flex flex-col items-center gap-6 shrink-0">
          {/* ✅ ADMIN SHIELD ONLY */}
          {isAdminUser() && <NavItem href="/admin" icon={<ShieldAlert size={24} />} />}

          {/* ✅ LOGOUT */}
          <div
            className="cursor-pointer hover:text-brand-orange transition-colors"
            onClick={() => clearAuth()}
            title="Logout"
          >
            <LogOut size={24} className="text-gray-500" />
          </div>
        </div>
      </aside>

      <main className="flex-1 flex flex-col items-center justify-center relative z-10 p-6">
        <h1 className="font-agency text-6xl font-bold text-[#FF8A00] tracking-wide mb-8 drop-shadow-lg">
          My Wallet
        </h1>

        <div className="w-full max-w-md bg-[#111] rounded-3xl border border-white/10 p-8 shadow-2xl relative overflow-hidden flex flex-col items-center">
          <div
            className={`absolute top-0 left-0 w-full h-1 opacity-50 transition-colors duration-500 ${
              mode === 'WITHDRAW' ? 'bg-[#FF8A00]' : 'bg-[#00FF00]'
            }`}
          ></div>

          <div
            className={`w-16 h-16 rounded-2xl flex items-center justify-center mb-6 transition-colors duration-500 ${
              mode === 'WITHDRAW' ? 'bg-[#FF8A00]/10 text-[#FF8A00]' : 'bg-[#00FF00]/10 text-[#00FF00]'
            }`}
          >
            {mode === 'WITHDRAW' ? <Building2 size={32} /> : <Download size={32} />}
          </div>

          <span className="text-[10px] text-gray-500 font-bold tracking-widest uppercase mb-1">Available Balance</span>
          <span className="font-agency text-5xl text-white font-bold tracking-wider mb-8">
            ${(balance || 0).toFixed(2)}
          </span>

          <div className="flex bg-[#1E1E1E] p-1 rounded-xl w-full mb-6 border border-white/5">
            <button
              onClick={() => setMode('DEPOSIT')}
              className={`flex-1 py-3 rounded-lg text-xs font-bold tracking-widest uppercase transition-all flex items-center justify-center gap-2 ${
                mode === 'DEPOSIT' ? 'bg-[#00FF00] text-black shadow-lg' : 'text-gray-500 hover:text-white'
              }`}
            >
              <Upload size={14} /> Deposit
            </button>

            <button
              onClick={() => setMode('WITHDRAW')}
              className={`flex-1 py-3 rounded-lg text-xs font-bold tracking-widest uppercase transition-all flex items-center justify-center gap-2 ${
                mode === 'WITHDRAW' ? 'bg-[#FF8A00] text-black shadow-lg' : 'text-gray-500 hover:text-white'
              }`}
            >
              <Building2 size={14} /> Withdraw
            </button>
          </div>

          <div className="w-full mb-6">
            <label className="block text-[9px] text-gray-500 font-bold uppercase tracking-wider mb-2 ml-1">Amount</label>
            <div className="relative group">
              <span className="absolute left-4 top-1/2 -translate-y-1/2 text-gray-400 font-agency text-2xl font-bold">
                $
              </span>
              <input
                type="text"
                value={amount}
                onChange={(e) => setAmount(e.target.value)}
                placeholder="0.00"
                className="w-full bg-[#161616] border border-white/10 rounded-xl py-4 pl-10 pr-4 text-2xl font-agency font-bold text-white outline-none focus:border-white/30 transition-all placeholder-gray-700"
              />
            </div>
          </div>

          <button
            onClick={handleTransaction}
            disabled={loading}
            className={`w-full py-4 rounded-xl font-agency text-xl font-bold tracking-widest uppercase transition-all shadow-lg
              ${
                mode === 'WITHDRAW'
                  ? 'bg-[#FF8A00] hover:bg-[#ff9f43] text-black shadow-[0_4px_20px_rgba(255,138,0,0.3)]'
                  : 'bg-[#00FF00] hover:bg-[#2ecc71] text-black shadow-[0_4px_20px_rgba(0,255,0,0.3)]'
              } ${loading ? 'opacity-50 cursor-wait' : ''}`}
          >
            {loading ? 'Processing...' : mode === 'WITHDRAW' ? 'Transfer to Bank' : 'Add Funds'}
          </button>
        </div>
      </main>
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
