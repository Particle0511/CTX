'use client';

import React, { useState, useEffect, useMemo } from 'react';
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
  Search,
  ClipboardList,
  CreditCard,
  ShieldAlert,
  ArrowLeft,
  Lock,
} from 'lucide-react';

import { fetchLeaderboard, Player } from '@/lib/api';
import { getAuthToken, getAuthUser, clearAuth } from '@/lib/auth';
import { getPlayerImageSmart, getTeamLogoByCode, USER_LOGO_IMG } from '@/lib/assets';

type Tab = 'traders' | 'assets';

interface TraderRow {
  id: string;
  name: string;
  balance: number;
  portfolioValue: number;
  netWorth: number;
}

type PlayerWithChange = Player & {
  changePercent: number;
};

function safeNumber(val: unknown, fallback = 0): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

export default function RankingsPage() {
  const router = useRouter();

  const token = useMemo(() => getAuthToken(), []);
  const user = useMemo(() => getAuthUser(), []);
  const isGuest = !token || !user?.id;

  const admin = useMemo(() => {
    if (isGuest) return false;
    return user?.role === 'ADMIN' || user?.email === 'admin@ctx.com';
  }, [isGuest, user]);

  const [activeTab, setActiveTab] = useState<Tab>('assets');

  const [assets, setAssets] = useState<PlayerWithChange[]>([]);
  const [assetsLoading, setAssetsLoading] = useState(true);

  const [traders, setTraders] = useState<TraderRow[]>([]);
  const [tradersLoading, setTradersLoading] = useState(false);

  const userName = useMemo(() => {
    if (isGuest) return 'Guest Trader';
    return user?.name || 'Trader';
  }, [isGuest, user]);

  const [balance, setBalance] = useState(0);
  const [search, setSearch] = useState('');

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

  useEffect(() => {
    if (isGuest) return;

    const u = getAuthUser();
    if (!u?.id || !token) return;

    const loadBalance = async () => {
      try {
        const resBalance = await fetch(`${API_URL}/market/balance/${u.id}`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });

        if (resBalance.status === 401) {
          clearAuth();
          return;
        }

        if (resBalance.ok) {
          const data: unknown = await resBalance.json();
          const bal = safeNumber((data as { balance?: unknown })?.balance, 0);
          setBalance(bal);
        }
      } catch (e) {
        console.error('Rankings header balance error:', e);
      }
    };

    loadBalance();
  }, [isGuest, token, API_URL]);

  // ✅ Assets leaderboard (guest allowed)
  useEffect(() => {
    const loadAssets = async () => {
      setAssetsLoading(true);

      try {
        const data = await fetchLeaderboard();

        const enriched: PlayerWithChange[] = data.map((p) => ({
          ...p,
          changePercent: Number(((Math.random() - 0.5) * 8).toFixed(2)),
        }));

        const sorted = [...enriched].sort((a, b) => safeNumber(b.currentPrice) - safeNumber(a.currentPrice));
        setAssets(sorted);
      } catch (e) {
        console.error('Assets leaderboard error:', e);
        setAssets([]);
      } finally {
        setAssetsLoading(false);
      }
    };

    loadAssets();
  }, []);

  // ✅ Traders leaderboard only if logged in AND tab open
  useEffect(() => {
    if (activeTab !== 'traders') return;
    if (isGuest) return;

    const loadTraders = async () => {
      setTradersLoading(true);

      try {
        const res = await fetch(`${API_URL}/market/leaderboard`, {
          headers: token ? { Authorization: `Bearer ${token}` } : undefined,
          cache: 'no-store',
        });

        if (res.status === 401) {
          clearAuth();
          return;
        }

        const data: unknown = await res.json();

        const arr: TraderRow[] = Array.isArray(data)
          ? data.map((x) => {
              const obj = x as Partial<TraderRow>;
              return {
                id: String(obj.id || ''),
                name: String(obj.name || 'Anonymous Trader'),
                balance: safeNumber(obj.balance, 0),
                portfolioValue: safeNumber(obj.portfolioValue, 0),
                netWorth: safeNumber(obj.netWorth, 0),
              };
            })
          : [];

        // ✅ sort by netWorth descending
        arr.sort((a, b) => safeNumber(b.netWorth) - safeNumber(a.netWorth));

        setTraders(arr);
      } catch (e) {
        console.error('Traders leaderboard error:', e);
        setTraders([]);
      } finally {
        setTradersLoading(false);
      }
    };

    loadTraders();
  }, [activeTab, token, API_URL, isGuest]);

  const handleLogout = () => clearAuth();

  const filteredAssets = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return assets;

    return assets.filter((a) => {
      const name = String(a.name || '').toLowerCase();
      const symbol = String(a.symbol || '').toLowerCase();
      const team = String(a.team || '').toLowerCase();
      return name.includes(q) || symbol.includes(q) || team.includes(q);
    });
  }, [assets, search]);

  const filteredTraders = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return traders;

    return traders.filter((t) => String(t.name || '').toLowerCase().includes(q));
  }, [traders, search]);

  return (
    <div className="flex h-screen w-full bg-black text-white font-sans overflow-hidden relative">
      <div
        className="absolute inset-0 z-0 opacity-100 pointer-events-none"
        style={{ backgroundImage: "url('/images/carbon-fiber.png')", backgroundSize: 'cover' }}
      />

      {/* ✅ SIDEBAR */}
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
          <NavItem href="/dashboard" icon={<LayoutDashboard size={24} />} tooltip="Market" />
          <NavItem href="/news" icon={<Newspaper size={24} />} tooltip="News" />

          {isGuest ? (
            <>
              <LockedNavItem icon={<Wallet size={24} />} tooltip="Portfolio (Login)" onClick={() => router.push('/login')} />
              <LockedNavItem icon={<ClipboardList size={24} />} tooltip="Orders (Login)" onClick={() => router.push('/login')} />
              <LockedNavItem icon={<CreditCard size={24} />} tooltip="Wallet (Login)" onClick={() => router.push('/login')} />
              <NavItem href="/rankings" icon={<Trophy size={24} />} active tooltip="Rankings" />
              <LockedNavItem icon={<Settings size={24} />} tooltip="Settings (Login)" onClick={() => router.push('/login')} />
            </>
          ) : (
            <>
              <NavItem href="/portfolio" icon={<Wallet size={24} />} tooltip="Portfolio" />
              <NavItem href="/orders" icon={<ClipboardList size={24} />} tooltip="Orders" />
              <NavItem href="/wallet" icon={<CreditCard size={24} />} tooltip="Wallet" />
              <NavItem href="/rankings" icon={<Trophy size={24} />} active tooltip="Rankings" />
              <NavItem href="/settings" icon={<Settings size={24} />} tooltip="Settings" />
            </>
          )}
        </div>

        <div className="mt-4 mb-2 flex flex-col items-center gap-6 shrink-0">
          {!isGuest && admin && <NavItem href="/admin" icon={<ShieldAlert size={24} />} tooltip="Admin" />}
          {!isGuest && (
            <div onClick={handleLogout} className="cursor-pointer hover:text-brand-orange transition-colors" title="Logout">
              <LogOut size={24} className="text-gray-500" />
            </div>
          )}
        </div>
      </aside>

      {/* MAIN */}
      <main className="flex-1 flex flex-col relative z-10 overflow-hidden bg-[#0a0a0a]/80">
        <header className="h-16 flex items-center justify-between px-8 border-b border-white/5 bg-black/40 backdrop-blur-sm shrink-0">
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.push('/')}
              className="w-10 h-10 rounded-full bg-brand-orange/20 border border-brand-orange/50 flex items-center justify-center hover:bg-brand-orange/30 transition-all"
              title="Back"
            >
              <ArrowLeft size={18} className="text-brand-orange" />
            </button>

            <div className="relative w-[420px]">
              <Search className="absolute left-4 top-2.5 text-gray-500" size={18} />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={`Search ${activeTab === 'assets' ? 'players, teams...' : 'traders...'} `}
                className="w-full bg-[#1E1E1E] rounded-full py-1.5 pl-12 pr-4 text-sm text-white border border-white/10 focus:border-brand-orange/50 transition-all outline-none"
              />
            </div>
          </div>

          {isGuest ? (
            <div className="flex items-center gap-3">
              <Link
                href="/login"
                className="px-5 py-2 rounded-full text-sm font-bold uppercase tracking-widest bg-white/5 border border-white/10 hover:border-brand-orange/40 hover:text-brand-orange transition-all"
              >
                Login
              </Link>
              <Link
                href="/signup"
                className="px-5 py-2 rounded-full text-sm font-bold uppercase tracking-widest bg-[#FF8A00] text-black hover:bg-[#ff9f43] transition-all shadow-[0_4px_15px_rgba(255,138,0,0.25)]"
              >
                Sign Up
              </Link>
            </div>
          ) : (
            <div className="flex items-center gap-3">
              <div className="text-right hidden md:block">
                <div className="font-agency text-lg tracking-wide uppercase">{userName}</div>
                <div className="text-xs text-gray-500 font-mono">
                  ${balance.toLocaleString(undefined, { minimumFractionDigits: 2 })} Balance
                </div>
              </div>

              <div className="w-10 h-10 rounded-full overflow-hidden border border-brand-orange/50 bg-brand-orange/10 relative">
                <Image src={USER_LOGO_IMG} alt="User" fill className="object-cover" />
              </div>
            </div>
          )}
        </header>

        {/* CONTENT */}
        <div className="flex-1 p-8 flex flex-col gap-6 overflow-hidden">
          <div className="shrink-0">
            <h1 className="font-agency text-6xl font-bold text-[#FF8A00] tracking-wide mb-6 drop-shadow-lg uppercase">
              Global Rankings
            </h1>

            <div className="flex gap-4">
              <button
                onClick={() => setActiveTab('assets')}
                className={`px-10 py-2.5 rounded-xl font-agency font-bold text-lg tracking-widest uppercase transition-all ${
                  activeTab === 'assets'
                    ? 'bg-[#FF9F43] text-black shadow-lg'
                    : 'bg-[#1E1E1E] text-gray-500 hover:text-white'
                }`}
              >
                Top Assets
              </button>

              <button
                onClick={() => {
                  if (isGuest) {
                    router.push('/login');
                    return;
                  }
                  setActiveTab('traders');
                }}
                className={`px-10 py-2.5 rounded-xl font-agency font-bold text-lg tracking-widest uppercase transition-all ${
                  activeTab === 'traders'
                    ? 'bg-[#FF9F43] text-black shadow-lg'
                    : 'bg-[#1E1E1E] text-gray-500 hover:text-white'
                }`}
              >
                Top Traders {isGuest ? '🔒' : ''}
              </button>
            </div>
          </div>

          {/* TABLE */}
          <div className="flex-1 bg-[#111] rounded-2xl border border-white/10 overflow-hidden shadow-xl flex flex-col min-h-0">
            {/* HEADER */}
            <div className="bg-[#1E1E1E] px-6 py-4 border-b border-white/5 grid grid-cols-12 gap-4 text-gray-400 font-bold text-xs uppercase tracking-wider shrink-0">
              <div className="col-span-2">Rank</div>

              {activeTab === 'assets' ? (
                <>
                  <div className="col-span-6">Asset</div>
                  <div className="col-span-4 text-right">Market Price</div>
                </>
              ) : (
                <>
                  <div className="col-span-4">Trader&apos;s Name</div>
                  <div className="col-span-2 text-right">Portfolio</div>
                  <div className="col-span-2 text-right">Cash</div>
                  <div className="col-span-2 text-right">Total Net Worth</div>
                  <div className="col-span-2 text-right"> </div>
                </>
              )}
            </div>

            {/* BODY */}
            <div className="flex-1 overflow-y-auto custom-scrollbar p-2">
              {/* ASSETS TAB */}
              {activeTab === 'assets' && (
                <>
                  {assetsLoading ? (
                    <div className="p-10 text-center text-gray-500 font-mono animate-pulse">
                      Loading assets...
                    </div>
                  ) : filteredAssets.length === 0 ? (
                    <div className="p-10 text-center text-gray-500 font-mono italic">No assets found.</div>
                  ) : (
                    filteredAssets.slice(0, 50).map((asset, idx) => {
                      const change = safeNumber(asset.changePercent, 0);
                      const isUp = change > 0;
                      const isDown = change < 0;

                      const playerImg = getPlayerImageSmart({ name: asset.name, symbol: asset.symbol });
                      const teamImg = getTeamLogoByCode(asset.team);
                      const slug = asset.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');

                      return (
                        <Link key={asset.id} href={`/asset/${slug}`} className="block">
                          <div className="grid grid-cols-12 gap-4 items-center p-4 hover:bg-[#1A1A1A] rounded-xl transition-colors border-b border-white/5 last:border-0 group">
                            <div className="col-span-2 flex items-center gap-3">
                              <span className="text-gray-500 font-mono text-lg w-6">{idx + 1}</span>
                              <span
                                className={`text-sm font-bold w-4 text-center ${
                                  isUp ? 'text-[#00FF00]' : isDown ? 'text-[#FF3B30]' : 'text-gray-500'
                                }`}
                              >
                                {isUp ? '▲' : isDown ? '▼' : '—'}
                              </span>
                            </div>

                            <div className="col-span-6 flex items-center gap-4 min-w-0">
                              <div className="w-12 h-12 rounded-full bg-gray-800 overflow-hidden border border-white/10 relative shrink-0">
                                <Image src={playerImg} alt={asset.name} fill className="object-cover" />
                              </div>

                              <div className="flex flex-col min-w-0">
                                <span className="font-sans font-bold text-white text-lg truncate">{asset.name}</span>

                                <span className="text-[10px] text-gray-500 font-mono uppercase flex items-center gap-2">
                                  <span className="w-5 h-5 relative inline-block">
                                    <Image src={teamImg} alt={asset.team} fill className="object-contain" />
                                  </span>
                                  <span>
                                    {asset.team} • {asset.symbol}
                                  </span>
                                </span>
                              </div>
                            </div>

                            <div className="col-span-4 text-right flex flex-col items-end">
                              <span className="font-mono text-white font-bold text-xl">
                                ${safeNumber(asset.currentPrice, 0).toFixed(2)}
                              </span>

                              <span
                                className={`text-[11px] font-mono font-bold ${
                                  isUp ? 'text-[#00FF00]' : isDown ? 'text-[#FF3B30]' : 'text-gray-500'
                                }`}
                              >
                                {isUp ? '+' : ''}
                                {change.toFixed(2)}%
                              </span>
                            </div>
                          </div>
                        </Link>
                      );
                    })
                  )}
                </>
              )}

              {/* TRADERS TAB */}
              {activeTab === 'traders' && (
                <>
                  {isGuest ? (
                    <div className="p-10 text-center text-gray-500 font-mono italic">
                      Traders leaderboard requires login 🔒
                      <div className="mt-4">
                        <Link
                          href="/login"
                          className="inline-flex items-center gap-2 px-6 py-2 rounded-full bg-white/5 border border-white/10 hover:border-brand-orange/40 hover:text-brand-orange transition-all"
                        >
                          <Lock size={16} />
                          Login to view
                        </Link>
                      </div>
                    </div>
                  ) : tradersLoading ? (
                    <div className="p-10 text-center text-gray-500 font-mono animate-pulse">Loading traders...</div>
                  ) : filteredTraders.length === 0 ? (
                    <div className="p-10 text-center text-gray-500 font-mono italic">No traders found.</div>
                  ) : (
                    filteredTraders.slice(0, 50).map((t, idx) => {
                      const portfolio = safeNumber(t.portfolioValue, 0);
                      const cash = safeNumber(t.balance, 0);
                      const netWorth = safeNumber(t.netWorth, 0);

                      const isUp = netWorth >= cash;
                      const isDown = netWorth < cash;

                      return (
                        <div
                          key={t.id}
                          className="grid grid-cols-12 gap-4 items-center p-4 hover:bg-[#1A1A1A] rounded-xl transition-colors border-b border-white/5 last:border-0"
                        >
                          {/* Rank */}
                          <div className="col-span-2 flex items-center gap-3">
                            <span className="text-gray-500 font-mono text-lg w-6">{idx + 1}</span>
                            <span
                              className={`text-sm font-bold w-4 text-center ${
                                isUp ? 'text-[#00FF00]' : isDown ? 'text-[#FF3B30]' : 'text-gray-500'
                              }`}
                            >
                              {isUp ? '▲' : isDown ? '▼' : '—'}
                            </span>
                          </div>

                          {/* Name */}
                          <div className="col-span-4 font-bold text-white text-lg tracking-wide truncate">
                            {t.name || 'Anonymous Trader'}
                          </div>

                          {/* Portfolio */}
                          <div className="col-span-2 text-right">
                            <span className="font-mono text-[#00FF00] font-bold text-xl">
                              ${portfolio.toFixed(2)}
                            </span>
                          </div>

                          {/* Cash */}
                          <div className="col-span-2 text-right">
                            <span className="font-mono text-[#FF8A00] font-bold text-xl">
                              ${cash.toFixed(2)}
                            </span>
                          </div>

                          {/* Net Worth */}
                          <div className="col-span-2 text-right">
                            <span className="font-mono text-white font-bold text-xl">
                              ${netWorth.toFixed(2)}
                            </span>
                          </div>

                          {/* Empty align */}
                          <div className="col-span-2 text-right" />
                        </div>
                      );
                    })
                  )}
                </>
              )}
            </div>
          </div>

          {isGuest && (
            <div className="text-center text-gray-500 text-xs font-mono italic">
              Guest mode: View-only Rankings. Login to start trading.
            </div>
          )}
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

function NavItem({
  icon,
  active = false,
  href,
  tooltip,
}: {
  icon: React.ReactNode;
  active?: boolean;
  href: string;
  tooltip?: string;
}) {
  return (
    <Link href={href} title={tooltip || ''}>
      <div
        className={`cursor-pointer p-3 rounded-xl transition-all duration-300 group relative ${
          active ? 'bg-white/5 border border-white/10 shadow-[0_0_15px_rgba(255,138,0,0.15)]' : 'hover:bg-white/5'
        } hover:scale-105`}
      >
        <div className={`${active ? 'text-brand-orange' : 'text-gray-500 group-hover:text-gray-200'}`}>{icon}</div>
        <div className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-[0_0_25px_rgba(255,138,0,0.12)]" />
      </div>
    </Link>
  );
}

function LockedNavItem({
  icon,
  tooltip,
  onClick,
}: {
  icon: React.ReactNode;
  tooltip?: string;
  onClick: () => void;
}) {
  return (
    <button
      type="button"
      onClick={onClick}
      title={tooltip || 'Login required'}
      className="relative cursor-pointer p-3 rounded-xl transition-all duration-300 group opacity-60 hover:opacity-90 hover:bg-white/5 hover:scale-105"
    >
      <div className="text-gray-600">{icon}</div>
      <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-black border border-white/10 flex items-center justify-center">
        <Lock size={12} className="text-brand-orange" />
      </div>
    </button>
  );
}
