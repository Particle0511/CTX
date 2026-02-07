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
  ArrowLeft,
  ClipboardList,
  CreditCard,
  ShieldAlert,
} from 'lucide-react';

import { getAuthToken, getAuthUser, clearAuth, isAdminUser } from '@/lib/auth';
import { fetchLeaderboard, Player } from '@/lib/api';
import { getPlayerImageByName, USER_LOGO_IMG } from '@/lib/assets';

interface Holding {
  assetId: string; // ✅ backend playerId
  quantity: number;
  averagePrice: number;
  currentPrice: number;
}

interface BackendPortfolioItem {
  playerId?: string;
  assetId?: string;
  quantity: number;
  avgPrice?: number;
  averagePrice?: number;
  player?: {
    currentPrice?: number;
  };
}

export default function PortfolioPage() {
  const router = useRouter();

  const [holdings, setHoldings] = useState<Holding[]>([]);
  const [loading, setLoading] = useState(true);

  const [stats, setStats] = useState({
    totalValue: 0,
    invested: 0,
    balance: 0,
  });

  const [userName, setUserName] = useState('Guest Trader');
  const [isAdmin, setIsAdmin] = useState(false);

  // ✅ Search state (functional search)
  const [search, setSearch] = useState('');

  // ✅ Load all players once and use it like a dictionary (id -> player)
  const [players, setPlayers] = useState<Player[]>([]);

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

  const playerMap = useMemo(() => {
    const map = new Map<string, Player>();
    for (const p of players) map.set(String(p.id), p);
    return map;
  }, [players]);

  // ✅ Filter holdings based on search
  const filteredHoldings = useMemo(() => {
    if (!search.trim()) return holdings;

    const q = search.toLowerCase().trim();

    return holdings.filter((h) => {
      const p = playerMap.get(String(h.assetId));
      const name = String(p?.name || '').toLowerCase();
      const symbol = String(p?.symbol || '').toLowerCase();
      const team = String(p?.team || '').toLowerCase();
      const id = String(h.assetId || '').toLowerCase();

      return (
        name.includes(q) ||
        symbol.includes(q) ||
        team.includes(q) ||
        id.includes(q)
      );
    });
  }, [holdings, playerMap, search]);

  useEffect(() => {
    setIsAdmin(isAdminUser());

    const loadPortfolio = async () => {
      const token = getAuthToken();
      const user = getAuthUser();

      if (!token || !user?.id) {
        router.push('/login');
        return;
      }

      setUserName(user.name || 'Trader');

      try {
        // ✅ 1) Load players list (so we can convert IDs -> Names)
        const allPlayers = await fetchLeaderboard();
        setPlayers(allPlayers);

        // ✅ 2) portfolio from market module
        const resPortfolio = await fetch(`${API_URL}/market/portfolio/${user.id}`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });

        if (resPortfolio.status === 401) {
          clearAuth();
          return;
        }

        const portfolioRaw: unknown = await resPortfolio.json();
        const portfolioData: BackendPortfolioItem[] = Array.isArray(portfolioRaw)
          ? (portfolioRaw as BackendPortfolioItem[])
          : [];

        // ✅ 3) balance from market module
        const resBalance = await fetch(`${API_URL}/market/balance/${user.id}`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });

        if (resBalance.status === 401) {
          clearAuth();
          return;
        }

        const balRaw: unknown = await resBalance.json();
        const balance =
          typeof (balRaw as { balance?: unknown })?.balance === 'number'
            ? (balRaw as { balance: number }).balance
            : Number((balRaw as { balance?: string })?.balance || 0);

        const enrichedHoldings: Holding[] = portfolioData.map((h) => {
          const avg = Number(h.averagePrice ?? h.avgPrice ?? 0);

          // ✅ live price priority
          // 1) backend "player.currentPrice"
          // 2) fallback -> lookup from leaderboard
          // 3) fallback -> avg
          const playerId = String(h.playerId || h.assetId || 'UNKNOWN');
          const p = allPlayers.find((x) => String(x.id) === playerId);

          const live = Number(h.player?.currentPrice ?? p?.currentPrice ?? avg);

          return {
            assetId: playerId,
            quantity: Number(h.quantity || 0),
            averagePrice: avg,
            currentPrice: live,
          };
        });

        // ✅ remove empty holdings
        const filtered = enrichedHoldings.filter((h) => h.quantity > 0);
        setHoldings(filtered);

        const invested = filtered.reduce(
          (acc, curr) => acc + curr.averagePrice * curr.quantity,
          0
        );

        const currentVal = filtered.reduce((acc, curr) => {
          const p = allPlayers.find((x) => String(x.id) === String(curr.assetId));
          const livePrice = Number(p?.currentPrice ?? curr.currentPrice ?? 0);
          return acc + livePrice * curr.quantity;
        }, 0);

        setStats({
          balance: Number(balance || 0),
          invested,
          totalValue: currentVal + Number(balance || 0),
        });
      } catch (e) {
        console.error('Portfolio Error', e);
      } finally {
        setLoading(false);
      }
    };

    loadPortfolio();
  }, [router, API_URL]);

  return (
    <div className="flex h-screen w-full bg-black text-white font-sans overflow-hidden relative">
      <div
        className="absolute inset-0 z-0 opacity-100 pointer-events-none"
        style={{ backgroundImage: "url('/images/carbon-fiber.png')", backgroundSize: 'cover' }}
      />

      {/* SIDEBAR */}
      <aside className="w-24 flex flex-col items-center py-6 border-r border-white/10 bg-[#0a0a0a]/90 backdrop-blur-md z-20 shrink-0 h-full">
        <Link href="/" className="mb-8">
          <Image
            src="/images/logo.png"
            alt="CTX"
            width={64}
            height={64}
            className="w-16 hover:scale-105 transition-transform"
          />
        </Link>

        <div className="flex flex-col gap-6 flex-1 w-full items-center overflow-y-auto scrollbar-hide">
          <NavItem href="/dashboard" icon={<LayoutDashboard size={24} />} />
          <NavItem href="/news" icon={<Newspaper size={24} />} />
          <NavItem href="/portfolio" icon={<Wallet size={24} />} active />
          <NavItem href="/orders" icon={<ClipboardList size={24} />} />
          <NavItem href="/wallet" icon={<CreditCard size={24} />} />
          <NavItem href="/rankings" icon={<Trophy size={24} />} />
          <NavItem href="/settings" icon={<Settings size={24} />} />
        </div>

        <div className="mt-4 mb-2 flex flex-col items-center gap-6 shrink-0">
          {isAdmin && <NavItem href="/admin" icon={<ShieldAlert size={24} />} />}

          <div
            onClick={() => clearAuth()}
            className="cursor-pointer hover:text-brand-orange transition-colors"
            title="Log out"
          >
            <LogOut size={24} className="text-gray-500" />
          </div>
        </div>
      </aside>

      {/* MAIN */}
      <main className="flex-1 flex flex-col relative z-10 overflow-hidden bg-[#0a0a0a]/80">
        {/* TOP BAR */}
        <header className="h-16 flex items-center justify-between px-8 border-b border-white/5 bg-black/40 backdrop-blur-sm shrink-0">
          <div className="relative w-[400px]">
            <Search className="absolute left-4 top-2.5 text-gray-500" size={18} />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search portfolio..."
              className="w-full bg-[#1E1E1E] rounded-full py-1.5 pl-12 pr-4 text-sm text-white border border-white/10 focus:border-brand-orange/50 transition-all"
            />
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden md:block">
              <div className="font-agency text-lg tracking-wide">{userName}</div>
              <div className="text-xs text-gray-500 font-mono">
                ${stats.balance.toLocaleString(undefined, { minimumFractionDigits: 2, maximumFractionDigits: 2 })} Balance
              </div>
            </div>

            {/* ✅ USER LOGO IMAGE */}
            <div className="w-10 h-10 rounded-full overflow-hidden border border-brand-orange/60 bg-black flex items-center justify-center">
              <Image src={USER_LOGO_IMG} alt="User" width={40} height={40} className="object-cover" />
            </div>
          </div>
        </header>

        {/* PAGE CONTENT */}
        <div className="flex-1 p-6 flex flex-col overflow-hidden">
          <div className="flex items-center gap-4 mb-6 shrink-0">
            {/* ✅ ORANGE BACK BUTTON */}
            <Link
              href="/dashboard"
              className="p-2 bg-brand-orange/20 border border-brand-orange/60 rounded-full hover:bg-brand-orange/30 transition-colors group"
            >
              <ArrowLeft size={24} className="text-brand-orange group-hover:text-white" />
            </Link>

            {/* ✅ FONT AGENCY */}
            <h1 className="font-agency text-6xl font-bold text-[#FF8A00] tracking-wide drop-shadow-lg uppercase">
              My Portfolio
            </h1>
          </div>

          {/* STATS */}
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 mb-6 shrink-0">
            <StatCard
              title="TOTAL NET WORTH"
              value={`$${stats.totalValue.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}`}
              color="text-white"
            />
            <StatCard
              title="INVESTED VALUE"
              value={`$${stats.invested.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}`}
              color="text-[#FF8A00]"
            />
            <StatCard
              title="BUYING POWER"
              value={`$${stats.balance.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}`}
              color="text-[#00FF00]"
            />
          </div>

          {/* HOLDINGS */}
          <div className="flex-1 bg-[#111] rounded-2xl border border-white/10 overflow-hidden shadow-xl flex flex-col min-h-0">
            <div className="bg-[#1E1E1E] px-6 py-3 border-b border-white/5 shrink-0">
              <h3 className="font-agency text-gray-300 font-bold text-2xl tracking-wide uppercase">
                Your Holdings
              </h3>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-2">
              {loading ? (
                <div className="text-center p-10 text-gray-500 animate-pulse">Loading holdings...</div>
              ) : filteredHoldings.length === 0 ? (
                <div className="text-center p-10 text-gray-500">
                  {search.trim()
                    ? 'No results found. Try another search.'
                    : 'You have no active holdings. Start trading!'}
                </div>
              ) : (
                filteredHoldings.map((holding) => {
                  const p = playerMap.get(String(holding.assetId));
                  return (
                    <HoldingRow
                      key={String(holding.assetId)}
                      assetId={holding.assetId}
                      quantity={holding.quantity}
                      averagePrice={holding.averagePrice}
                      currentPrice={Number(p?.currentPrice ?? holding.currentPrice ?? 0)}
                      name={p?.name}
                      symbol={p?.symbol}
                    />
                  );
                })
              )}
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

function StatCard({ title, value, color }: { title: string; value: string; color: string }) {
  return (
    <div className="bg-[#111] rounded-2xl border border-white/10 p-6 flex flex-col items-center justify-center shadow-lg hover:border-white/20 transition-all">
      <span className="font-agency text-gray-500 font-bold text-xs tracking-widest uppercase mb-2">
        {title}
      </span>
      <span className={`font-agency text-6xl font-bold tracking-wider ${color} drop-shadow-md`}>
        {value}
      </span>
    </div>
  );
}

// ✅ Updated HoldingRow (now uses local headshots from /players folder)
function HoldingRow(props: {
  assetId: string;
  quantity: number;
  averagePrice: number;
  currentPrice: number;
  name?: string;
  symbol?: string;
}) {
  const change =
    props.averagePrice > 0 ? ((props.currentPrice - props.averagePrice) / props.averagePrice) * 100 : 0;

  // ✅ if we have player name then open slug page
  const assetSlug = props.name ? props.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') : props.assetId;

  const img = getPlayerImageByName(props.name);

  return (
    <Link href={`/asset/${assetSlug}`}>
      <div className="flex items-center justify-between p-4 hover:bg-[#1A1A1A] rounded-xl transition-colors cursor-pointer group border-b border-white/5 last:border-0">
        <div className="flex items-center gap-6">
          <div className="w-10 h-10 rounded-full bg-gray-700 overflow-hidden border border-white/10 relative">
            <Image src={img} alt={props.name || props.assetId} fill className="object-cover" />
          </div>

          <div className="flex flex-col">
            <span className="font-agency font-bold text-white text-lg uppercase">
              {props.name || props.assetId}
            </span>
            <span className="text-[10px] text-gray-500 font-mono">{props.symbol || props.assetId}</span>
          </div>
        </div>

        <div className="flex items-center gap-16">
          <span className="font-mono text-white font-bold tracking-wide">{props.quantity} SHARES</span>
        </div>

        <div className="flex items-center gap-8">
          <div className="text-right">
            <span className={`${change >= 0 ? 'text-[#00FF00]' : 'text-[#FF3B30]'} font-bold mr-3`}>
              {change >= 0 ? '+' : ''}
              {change.toFixed(2)}%
            </span>
            <span className="text-white font-mono font-bold">
              $
              {props.currentPrice.toLocaleString(undefined, {
                minimumFractionDigits: 2,
                maximumFractionDigits: 2,
              })}
            </span>
          </div>

          {/* ✅ SELL navigates to asset page */}
          <button
            className="px-6 py-1.5 border border-[#FF3B30] text-[#FF3B30] font-bold rounded-lg hover:bg-[#FF3B30] hover:text-white transition-all text-sm tracking-wide shadow-[0_0_10px_rgba(255,59,48,0.1)] hover:shadow-[0_0_15px_rgba(255,59,48,0.4)]"
            onClick={(e) => {
              e.preventDefault();
              e.stopPropagation();
              window.location.href = `/asset/${assetSlug}`;
            }}
          >
            SELL
          </button>
        </div>
      </div>
    </Link>
  );
}
