'use client';

import React, { useEffect, useMemo, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { motion, AnimatePresence } from 'framer-motion';
import {
  LayoutDashboard,
  Newspaper,
  Trophy,
  Wallet,
  Settings,
  Search,
  LogOut,
  ChevronDown,
  ClipboardList,
  CreditCard,
  ShieldAlert,
  Check,
  Lock,
} from 'lucide-react';
import { LineChart, Line, ResponsiveContainer, YAxis } from 'recharts';

import { fetchLeaderboard, Player, fetchChartData } from '@/lib/api';
import { getAuthToken, getAuthUser, clearAuth, isAdminUser } from '@/lib/auth';
import { getPlayerImageSmart, getTeamLogoByCode, USER_LOGO_IMG } from '@/lib/assets';

// --- TYPES ---
interface DashboardPlayer extends Player {
  chartData: { val: number }[];
  changePercent: number;
}

interface NewsItem {
  id: string;
  content: string;
  impact: 'POSITIVE' | 'NEGATIVE' | 'NEUTRAL';
}

interface PlayerRowProps {
  rank: number;
  name: string;
  symbol?: string;
  team?: string;
  price: string;
  change: string;
  volume: string;
  chartData: { val: number }[];
  isDown?: boolean;
  isGuest?: boolean;
}

interface WidgetRowProps {
  name: string;
  val: string;
  isUp: boolean;
  image?: string;
}

type SortKey = 'PRICE_DESC' | 'PRICE_ASC' | 'CHANGE_DESC' | 'CHANGE_ASC' | 'NAME_ASC' | 'TEAM_ASC';

// --- LIVE NEWS GENERATOR ENGINE (LOCAL) ---
const NEWS_TEMPLATES = [
  { text: 'BREAKING: {player} scores 50 points, stock surges 8%!', impact: 'POSITIVE' },
  { text: 'Rumor: {team} looking to trade for {player} before deadline.', impact: 'NEUTRAL' },
  { text: 'Injury Report: {player} listed as questionable (Ankle).', impact: 'NEGATIVE' },
  { text: 'Market Watch: {player} volume hits all-time high.', impact: 'POSITIVE' },
  { text: 'Analyst Upgrade: {player} price target raised to $150.', impact: 'POSITIVE' },
  { text: '{team} on 10-game winning streak, team assets bullish.', impact: 'POSITIVE' },
  { text: 'Controversy: League fines {player} for post-game comments.', impact: 'NEGATIVE' },
  { text: 'Tech Update: {team} announces new arena sponsorship deal.', impact: 'POSITIVE' },
] as const;

const PLAYERS = ['LeBron James', 'Steph Curry', 'Luka Doncic', 'Nikola Jokic', 'Giannis', 'Tatum', 'Wembanyama', 'Shai', 'Durant'] as const;
const TEAMS = ['Lakers', 'Warriors', 'Celtics', 'Knicks', 'Heat', 'Suns', 'Bucks', 'Nuggets'] as const;

const pick = <T,>(arr: readonly T[]): T => arr[Math.floor(Math.random() * arr.length)];

const generateLocalNews = (): NewsItem[] => {
  return Array.from({ length: 10 }).map((_, i) => {
    const template = pick(NEWS_TEMPLATES);
    const player = pick(PLAYERS);
    const team = pick(TEAMS);

    const content = template.text.replace('{player}', player).replace('{team}', team);

    return {
      id: `news-${i}-${Date.now()}`,
      content,
      impact: template.impact as NewsItem['impact'],
    };
  });
};

export default function DashboardPage() {
  const router = useRouter();
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

  const token = useMemo(() => getAuthToken(), []);
  const user = useMemo(() => getAuthUser(), []);
  const isGuest = !token || !user?.id;

  const [playersRaw, setPlayersRaw] = useState<DashboardPlayer[]>([]);
  const [news, setNews] = useState<NewsItem[]>([]);
  const [currentNewsIndex, setCurrentNewsIndex] = useState(0);
  const [loading, setLoading] = useState(true);

  const isAdmin = useMemo(() => (!isGuest ? isAdminUser() : false), [isGuest]);

  const userName = useMemo(() => {
    if (isGuest) return 'Guest Trader';
    return user?.name || 'Trader';
  }, [isGuest, user]);

  const [balance, setBalance] = useState(0);

  // ✅ search + sorting
  const [search, setSearch] = useState('');
  const [sortKey, setSortKey] = useState<SortKey>('PRICE_DESC');
  const [sortOpen, setSortOpen] = useState(false);

  const fetchBalance = async () => {
    if (isGuest) return;
    const t = getAuthToken();
    const u = getAuthUser();
    if (!t || !u?.id) return;

    try {
      const res = await fetch(`${API_URL}/market/balance/${u.id}`, {
        headers: { Authorization: `Bearer ${t}` },
        cache: 'no-store',
      });

      if (res.status === 401) {
        clearAuth();
        return;
      }

      const data: unknown = await res.json();
      const bal =
        typeof (data as { balance?: unknown })?.balance === 'number'
          ? (data as { balance: number }).balance
          : Number((data as { balance?: string })?.balance || 0);

      setBalance(Number(bal || 0));
    } catch (e) {
      console.error('Dashboard balance fetch error:', e);
    }
  };

  // ✅ Load market feed for BOTH guest + logged in
  useEffect(() => {
    const loadData = async () => {
      try {
        setLoading(true);

        const marketData = await fetchLeaderboard().catch(() => []);
        setNews(generateLocalNews());

        const playersWithCharts: DashboardPlayer[] = await Promise.all(
          marketData.map(async (p) => {
            const history = await fetchChartData(p.id).catch(() => []);

            const current = Number(p.currentPrice || 0);
            const open = history.length > 0 ? Number(history[history.length - 1].price || current) : current;
            const changePct = open !== 0 ? ((current - open) / open) * 100 : 0;

            const chartData =
              history.length > 0
                ? history.map((h: { price: number }) => ({ val: Number(h.price || 0) })).reverse()
                : Array.from({ length: 10 }).map(() => ({
                    val: current + (Math.random() - 0.5) * 2,
                  }));

            return {
              ...p,
              changePercent: changePct,
              chartData,
            };
          })
        );

        setPlayersRaw(playersWithCharts);

        // ✅ only logged-in fetches balance
        if (!isGuest) await fetchBalance();
      } catch (e) {
        console.error('Dashboard Load Error:', e);
      } finally {
        setLoading(false);
      }
    };

    loadData();

    const interval = setInterval(loadData, 5000);
    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [isGuest]);

  // ✅ rotate news
  useEffect(() => {
    if (news.length === 0) return;
    const timer = setInterval(() => {
      setCurrentNewsIndex((prev) => (prev + 1) % news.length);
    }, 5000);
    return () => clearInterval(timer);
  }, [news]);

  const handleLogout = () => clearAuth();

  // ✅ filter + sort properly
  const players = useMemo(() => {
    const q = search.trim().toLowerCase();

    let arr = playersRaw;

    if (q) {
      arr = arr.filter((p) => {
        const name = String(p.name || '').toLowerCase();
        const symbol = String(p.symbol || '').toLowerCase();
        const team = String(p.team || '').toLowerCase();
        return name.includes(q) || symbol.includes(q) || team.includes(q);
      });
    }

    const sorted = [...arr];

    const safeTeam = (t?: string) => String(t || '');
    const safeName = (n?: string) => String(n || '');
    const safeNum = (v?: number) => Number(v || 0);

    if (sortKey === 'PRICE_DESC') sorted.sort((a, b) => safeNum(b.currentPrice) - safeNum(a.currentPrice));
    if (sortKey === 'PRICE_ASC') sorted.sort((a, b) => safeNum(a.currentPrice) - safeNum(b.currentPrice));

    if (sortKey === 'CHANGE_DESC') sorted.sort((a, b) => safeNum(b.changePercent) - safeNum(a.changePercent));
    if (sortKey === 'CHANGE_ASC') sorted.sort((a, b) => safeNum(a.changePercent) - safeNum(b.changePercent));

    if (sortKey === 'NAME_ASC') sorted.sort((a, b) => safeName(a.name).localeCompare(safeName(b.name)));
    if (sortKey === 'TEAM_ASC') sorted.sort((a, b) => safeTeam(a.team).localeCompare(safeTeam(b.team)));

    return sorted;
  }, [playersRaw, search, sortKey]);

  const topGainers = useMemo(
    () => [...playersRaw].sort((a, b) => b.changePercent - a.changePercent).slice(0, 4),
    [playersRaw]
  );
  const topLosers = useMemo(
    () => [...playersRaw].sort((a, b) => a.changePercent - b.changePercent).slice(0, 4),
    [playersRaw]
  );
  const blueChips = useMemo(
    () => [...playersRaw].sort((a, b) => (b.currentPrice || 0) - (a.currentPrice || 0)).slice(0, 4),
    [playersRaw]
  );

  const sortLabel = useMemo(() => {
    const map: Record<SortKey, string> = {
      PRICE_DESC: 'Price (High → Low)',
      PRICE_ASC: 'Price (Low → High)',
      CHANGE_DESC: '24h % (High → Low)',
      CHANGE_ASC: '24h % (Low → High)',
      NAME_ASC: 'Name (A → Z)',
      TEAM_ASC: 'Team (A → Z)',
    };
    return map[sortKey];
  }, [sortKey]);

  return (
    <div className="flex h-screen w-full bg-black text-white font-sans overflow-hidden relative">
      <div
        className="absolute inset-0 z-0 opacity-20 pointer-events-none"
        style={{ backgroundImage: "url('/images/carbon-fiber.png')", backgroundSize: 'cover' }}
      />

      {/* ✅ SIDEBAR ALWAYS VISIBLE (guest + logged in) */}
      <aside className="w-24 flex flex-col items-center py-6 border-r border-white/10 bg-[#0a0a0a]/90 backdrop-blur-md z-20 shrink-0 h-full">
        <Link href="/" className="mb-8">
          <Image src="/images/logo.png" alt="CTX" width={64} height={64} className="w-16 hover:scale-105 transition-transform" />
        </Link>

        <div className="flex flex-col gap-6 flex-1 w-full items-center overflow-y-auto scrollbar-hide">
          <NavItem href="/dashboard" icon={<LayoutDashboard size={24} />} active tooltip="Market" />
          <NavItem href="/news" icon={<Newspaper size={24} />} tooltip="News" />

          {/* 🔒 Locked for guest */}
          {isGuest ? (
            <>
              <LockedNavItem icon={<Wallet size={24} />} tooltip="Portfolio (Login)" onClick={() => router.push('/login')} />
              <LockedNavItem icon={<ClipboardList size={24} />} tooltip="Orders (Login)" onClick={() => router.push('/login')} />
              <LockedNavItem icon={<CreditCard size={24} />} tooltip="Wallet (Login)" onClick={() => router.push('/login')} />
              <NavItem href="/rankings" icon={<Trophy size={24} />} tooltip="Rankings" />
              <LockedNavItem icon={<Settings size={24} />} tooltip="Settings (Login)" onClick={() => router.push('/login')} />
            </>
          ) : (
            <>
              <NavItem href="/portfolio" icon={<Wallet size={24} />} tooltip="Portfolio" />
              <NavItem href="/orders" icon={<ClipboardList size={24} />} tooltip="Orders" />
              <NavItem href="/wallet" icon={<CreditCard size={24} />} tooltip="Wallet" />
              <NavItem href="/rankings" icon={<Trophy size={24} />} tooltip="Rankings" />
              <NavItem href="/settings" icon={<Settings size={24} />} tooltip="Settings" />
            </>
          )}
        </div>

        <div className="mt-4 mb-2 flex flex-col items-center gap-6 shrink-0">
          {!isGuest && isAdmin && <NavItem href="/admin" icon={<ShieldAlert size={24} />} tooltip="Admin" />}

          {!isGuest && (
            <div
              onClick={handleLogout}
              className="cursor-pointer text-brand-orange hover:text-white hover:bg-brand-orange/20 p-3 rounded-xl transition-all duration-300"
              title="Log Out"
            >
              <LogOut size={24} />
            </div>
          )}
        </div>
      </aside>

      {/* MAIN */}
      <main className="flex-1 flex flex-col relative z-10 overflow-hidden">
        {/* HEADER */}
        <header className="h-16 flex items-center justify-between px-8 border-b border-white/5 bg-black/40 backdrop-blur-sm shrink-0">
          <div className="relative w-[420px]">
            <Search className="absolute left-4 top-2.5 text-gray-500" size={18} />
            <input
              type="text"
              placeholder="Search players, teams..."
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              className="w-full bg-[#1E1E1E] rounded-full py-1.5 pl-12 pr-4 text-sm text-white placeholder-gray-500 outline-none border border-white/10 focus:border-brand-orange/50 transition-all"
            />
          </div>

          {/* ✅ Right side changes for guest */}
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
                <div className="font-agency text-lg tracking-wide">{userName}</div>
                <div className="text-xs text-gray-500 font-mono">
                  ${balance.toLocaleString(undefined, { minimumFractionDigits: 2 })} Balance
                </div>
              </div>

              <div className="w-10 h-10 rounded-full overflow-hidden border border-brand-orange/50 bg-brand-orange/10 flex items-center justify-center">
                <Image src={USER_LOGO_IMG} alt="User" width={40} height={40} className="object-cover" />
              </div>
            </div>
          )}
        </header>

        {/* TOP MOVERS TICKER */}
        <div className="h-10 bg-[#121212] flex items-center overflow-hidden whitespace-nowrap border-b border-white/5 relative shrink-0">
          <div className="absolute left-0 z-20 bg-[#121212] h-full flex items-center px-6 font-agency font-bold text-gray-400 text-sm tracking-widest border-r border-white/10 shadow-[5px_0_15px_rgba(0,0,0,0.5)]">
            TOP MOVERS
          </div>

          <div className="flex items-center gap-16 pl-48" style={{ animation: 'marquee 25s linear infinite' }}>
            {playersRaw.slice(0, 10).map((p) => (
              <TickerItem
                key={p.id}
                name={p.symbol || p.name}
                val={`${p.changePercent > 0 ? '+' : ''}${p.changePercent.toFixed(2)}%`}
                up={p.changePercent >= 0}
              />
            ))}
          </div>
        </div>

        {/* BODY */}
        <div className="flex-1 p-4 grid grid-cols-12 gap-4 overflow-hidden h-full">
          {/* MARKET FEED */}
          <div className="col-span-12 lg:col-span-9 bg-[#111] rounded-2xl border border-white/10 p-5 flex flex-col h-full shadow-xl relative overflow-hidden">
            <div className="flex justify-between items-center mb-4 shrink-0">
              <h2 className="font-agency text-2xl font-bold tracking-wide text-white">Market Feed</h2>

              {/* SORT DROPDOWN */}
              <div className="relative">
                <div className="flex items-center gap-3">
                  <span className="text-gray-500 text-sm font-sans">Sort by:</span>

                  <button
                    type="button"
                    onClick={() => setSortOpen((s) => !s)}
                    className="flex items-center gap-2 bg-[#1E1E1E] px-3 py-1.5 rounded-lg border border-white/10 cursor-pointer hover:border-brand-orange/30 transition-colors"
                  >
                    <span className="font-sans text-sm text-white">{sortLabel}</span>
                    <ChevronDown size={14} className="text-brand-orange" />
                  </button>
                </div>

                <AnimatePresence>
                  {sortOpen && (
                    <motion.div
                      initial={{ opacity: 0, y: 8 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0, y: 8 }}
                      transition={{ duration: 0.15 }}
                      className="absolute right-0 mt-2 w-56 bg-[#0f0f0f] border border-white/10 rounded-xl shadow-2xl overflow-hidden z-50"
                    >
                      <SortOption label="Price (High → Low)" active={sortKey === 'PRICE_DESC'} onClick={() => { setSortKey('PRICE_DESC'); setSortOpen(false); }} />
                      <SortOption label="Price (Low → High)" active={sortKey === 'PRICE_ASC'} onClick={() => { setSortKey('PRICE_ASC'); setSortOpen(false); }} />
                      <SortOption label="24h % (High → Low)" active={sortKey === 'CHANGE_DESC'} onClick={() => { setSortKey('CHANGE_DESC'); setSortOpen(false); }} />
                      <SortOption label="24h % (Low → High)" active={sortKey === 'CHANGE_ASC'} onClick={() => { setSortKey('CHANGE_ASC'); setSortOpen(false); }} />
                      <SortOption label="Name (A → Z)" active={sortKey === 'NAME_ASC'} onClick={() => { setSortKey('NAME_ASC'); setSortOpen(false); }} />
                      <SortOption label="Team (A → Z)" active={sortKey === 'TEAM_ASC'} onClick={() => { setSortKey('TEAM_ASC'); setSortOpen(false); }} />
                    </motion.div>
                  )}
                </AnimatePresence>
              </div>
            </div>

            <div className="grid grid-cols-12 text-gray-500 text-xs mb-2 px-4 uppercase tracking-wider font-bold border-b border-white/5 pb-3 shrink-0 font-sans">
              <div className="col-span-1">#</div>
              <div className="col-span-3">Player</div>
              <div className="col-span-1 text-center">Team</div>
              <div className="col-span-2">Price</div>
              <div className="col-span-2">24h %</div>
              <div className="col-span-2">Trend</div>
              <div className="col-span-1 text-right">Vol (est)</div>
            </div>

            <div className="flex-1 overflow-y-auto pr-2 -mr-2 scrollbar-hide">
              {loading ? (
                <div className="text-center py-10 text-gray-500">Connecting to Exchange...</div>
              ) : players.length === 0 ? (
                <div className="text-center py-10 text-gray-500 font-mono italic">No assets found.</div>
              ) : (
                <div className="space-y-1 pb-2">
                  {players.map((p, idx) => (
                    <PlayerRow
                      key={p.id}
                      rank={idx + 1}
                      name={p.name}
                      symbol={p.symbol}
                      team={p.team}
                      price={`$${Number(p.currentPrice || 0).toFixed(2)}`}
                      change={`${(p.changePercent || 0) > 0 ? '+' : ''}${Number(p.changePercent || 0).toFixed(2)}%`}
                      volume={(Math.random() * 20 + 5).toFixed(1) + 'M'}
                      chartData={p.chartData}
                      isDown={(p.changePercent || 0) < 0}
                      isGuest={isGuest}
                    />
                  ))}
                </div>
              )}
            </div>

            {/* ✅ Guest hint below market feed */}
            {isGuest && (
              <div className="mt-3 text-center text-gray-500 text-xs font-mono italic">
                Guest mode: Market is view-only. Login to Buy/Sell assets.
              </div>
            )}
          </div>

          {/* RIGHT SIDEBAR */}
          <div className="col-span-12 lg:col-span-3 flex flex-col h-full gap-3 overflow-hidden">
            {/* LIVE NEWS */}
            <div className="bg-[#111] rounded-2xl border border-white/10 p-3 relative overflow-hidden shrink-0 h-[100px] shadow-lg">
              <h3 className="font-agency text-[#FF8A00] text-lg font-bold tracking-wide mb-1">Live News</h3>
              <div className="absolute top-3 right-3 text-[10px] text-gray-500 font-mono">LIVE FEED</div>

              <AnimatePresence mode="wait">
                <motion.div
                  key={currentNewsIndex}
                  initial={{ opacity: 0, y: 10 }}
                  animate={{ opacity: 1, y: 0 }}
                  exit={{ opacity: 0, y: -10 }}
                  transition={{ duration: 0.4 }}
                  className="text-gray-300 text-xs leading-snug font-sans line-clamp-3"
                >
                  {news.length > 0 ? (
                    <>
                      <span
                        className={`font-bold mr-1 ${
                          news[currentNewsIndex].impact === 'POSITIVE'
                            ? 'text-[#00FF00]'
                            : news[currentNewsIndex].impact === 'NEGATIVE'
                            ? 'text-[#FF3B30]'
                            : 'text-white'
                        }`}
                      >
                        {news[currentNewsIndex].impact === 'POSITIVE'
                          ? '▲'
                          : news[currentNewsIndex].impact === 'NEGATIVE'
                          ? '▼'
                          : '•'}
                      </span>
                      {news[currentNewsIndex].content}
                    </>
                  ) : (
                    'Scanning market news...'
                  )}
                </motion.div>
              </AnimatePresence>
            </div>

            {/* WIDGETS */}
            <div className="flex-1 flex flex-col gap-3 min-h-0 overflow-hidden">
              <div className="flex-1 bg-[#111] rounded-2xl border border-white/10 p-3 flex flex-col shadow-lg overflow-hidden">
                <div className="flex justify-between items-center border-b border-white/5 pb-1 mb-2 shrink-0">
                  <h3 className="text-md font-bold text-white">Top Gainers</h3>
                  <span className="text-[10px] text-gray-500 uppercase">% Change</span>
                </div>
                <div className="flex flex-col flex-1 justify-evenly">
                  {topGainers.map((p) => (
                    <WidgetRow
                      key={p.id}
                      name={p.symbol || p.name}
                      val={`+${p.changePercent.toFixed(2)}%`}
                      isUp={true}
                      image={getPlayerImageSmart({ name: p.name, symbol: p.symbol })}
                    />
                  ))}
                </div>
              </div>

              <div className="flex-1 bg-[#111] rounded-2xl border border-white/10 p-3 flex flex-col shadow-lg overflow-hidden">
                <div className="flex justify-between items-center border-b border-white/5 pb-1 mb-2 shrink-0">
                  <h3 className="text-md font-bold text-white">Top Losers</h3>
                  <span className="text-[10px] text-gray-500 uppercase">% Change</span>
                </div>
                <div className="flex flex-col flex-1 justify-evenly">
                  {topLosers.map((p) => (
                    <WidgetRow
                      key={p.id}
                      name={p.symbol || p.name}
                      val={`${p.changePercent.toFixed(2)}%`}
                      isUp={false}
                      image={getPlayerImageSmart({ name: p.name, symbol: p.symbol })}
                    />
                  ))}
                </div>
              </div>

              <div className="flex-1 bg-[#111] rounded-2xl border border-white/10 p-3 flex flex-col shadow-lg overflow-hidden">
                <div className="flex justify-between items-center border-b border-white/5 pb-1 mb-2 shrink-0">
                  <h3 className="text-md font-bold text-white">Blue Chips</h3>
                  <span className="text-[10px] text-gray-500 uppercase">Price</span>
                </div>
                <div className="flex flex-col flex-1 justify-evenly">
                  {blueChips.map((p) => (
                    <WidgetRow
                      key={p.id}
                      name={p.symbol || p.name}
                      val={`$${Number(p.currentPrice || 0).toFixed(0)}`}
                      isUp={true}
                      image={getPlayerImageSmart({ name: p.name, symbol: p.symbol })}
                    />
                  ))}
                </div>
              </div>
            </div>

            {/* MARKET STATUS */}
            <div className="shrink-0 bg-[#111] rounded-xl border border-white/10 p-2.5 flex items-center justify-between shadow-lg h-10 mt-auto">
              <span className="text-gray-500 font-sans text-xs">Market Status</span>
              <div className="flex items-center gap-2">
                <div className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-[#00FF00] opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-[#00FF00]"></span>
                </div>
                <span className="font-agency font-bold tracking-wider text-[#00FF00] text-sm">OPEN</span>
              </div>
            </div>
          </div>
        </div>
      </main>

      <style jsx global>{`
        @keyframes marquee {
          0% {
            transform: translateX(0);
          }
          100% {
            transform: translateX(-100%);
          }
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

/* ---------------- SUB COMPONENTS ---------------- */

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

function TickerItem({ name, val, up }: { name: string; val: string; up: boolean }) {
  return (
    <div className="flex items-center gap-2 font-mono text-sm shrink-0">
      <span className="font-bold text-gray-300 tracking-wide font-sans">{name}</span>
      <span className={up ? 'text-[#00FF00]' : 'text-[#FF3B30]'}>{val}</span>
      <span className="text-xs text-gray-600">{up ? '▲' : '▼'}</span>
    </div>
  );
}

function PlayerRow({ rank, name, symbol, team, price, change, volume, chartData, isDown = false, isGuest }: PlayerRowProps) {
  const assetId = name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
  const playerImg = getPlayerImageSmart({ name, symbol });
  const teamLogo = getTeamLogoByCode(team);

  // ✅ guests can open asset page BUT buy/sell will enforce login there (already handled in your asset page)
  return (
    <Link href={`/asset/${assetId}`} className="block">
      <div className="grid grid-cols-12 items-center bg-[#161616] hover:bg-[#1f1f1f] rounded-xl py-3.5 px-4 border border-transparent hover:border-white/5 transition-all cursor-pointer group shadow-sm">
        <div className="col-span-1 text-gray-600 font-mono text-sm">{rank}</div>

        <div className="col-span-3 flex items-center gap-3">
          <div className="w-9 h-9 rounded-full bg-gray-800 overflow-hidden relative border border-white/10 group-hover:border-brand-orange/50 transition-colors shrink-0">
            <Image src={playerImg} alt={name} fill className="object-cover" />
          </div>
          <div className="flex flex-col">
            <span className="font-sans font-semibold text-white text-sm truncate pr-2 leading-none">{name}</span>
            <span className="text-[10px] text-gray-500 font-mono">{symbol}</span>
          </div>
        </div>

        <div className="col-span-1 flex items-center justify-center">
          <div className="w-7 h-7 rounded-full bg-black/30 border border-white/10 relative overflow-hidden">
            <Image src={teamLogo} alt={team || 'TEAM'} fill className="object-contain p-1" />
          </div>
        </div>

        <div className="col-span-2 font-mono text-sm text-gray-200">{price}</div>

        <div className={`col-span-2 font-mono text-sm font-bold ${isDown ? 'text-[#FF3B30]' : 'text-[#00FF00]'}`}>
          {change}
        </div>

        <div className="col-span-2 h-8 w-20 opacity-80 group-hover:opacity-100 transition-opacity">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={chartData}>
              <YAxis domain={['dataMin', 'dataMax']} hide />
              <Line type="basis" dataKey="val" stroke={isDown ? '#FF3B30' : '#00FF00'} strokeWidth={1.5} dot={false} isAnimationActive={false} />
            </LineChart>
          </ResponsiveContainer>
        </div>

        <div className="col-span-1 text-right text-gray-500 font-mono text-sm">{volume}</div>

        {/* ✅ tiny guest label (optional premium touch) */}
        {isGuest && (
          <div className="col-span-12 mt-2 text-[10px] text-gray-600 font-mono italic hidden lg:block">
            View-only
          </div>
        )}
      </div>
    </Link>
  );
}

function WidgetRow({ name, val, isUp, image }: WidgetRowProps) {
  return (
    <div className="flex justify-between items-center group cursor-pointer py-1 hover:bg-white/5 rounded-lg px-2 -mx-2 transition-colors">
      <div className="flex items-center gap-3">
        <div className="w-7 h-7 rounded-full bg-gray-800 relative overflow-hidden border border-white/10 group-hover:border-brand-orange/30">
          <Image src={image || '/placeholders/player-placeholder.png'} alt={name} fill className="object-cover" />
        </div>
        <span className="font-sans font-medium text-xs text-gray-300">{name}</span>
      </div>
      <span className={`font-mono text-xs font-bold ${isUp ? 'text-[#00FF00]' : 'text-[#FF3B30]'}`}>{val}</span>
    </div>
  );
}

function SortOption({ label, active, onClick }: { label: string; active: boolean; onClick: () => void }) {
  return (
    <button type="button" onClick={onClick} className="w-full flex items-center justify-between px-4 py-3 text-left hover:bg-white/5 transition-colors">
      <span className={`text-sm ${active ? 'text-white' : 'text-gray-400'}`}>{label}</span>
      {active && <Check size={16} className="text-brand-orange" />}
    </button>
  );
}
