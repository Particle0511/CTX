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
  LogOut,
  ClipboardList,
  CreditCard,
  ShieldAlert,
  Search,
  ArrowLeft,
  Lock,
} from 'lucide-react';

import { getAuthToken, getAuthUser, clearAuth } from '@/lib/auth';
import { USER_LOGO_IMG } from '@/lib/assets';

// --- TYPES ---
type NewsCategory = 'PLAYER' | 'INDUSTRY' | 'TRADE' | 'GENERAL';
type Impact = 'POSITIVE' | 'NEGATIVE' | 'NEUTRAL' | 'HIGH VOLATILITY';

interface NewsItem {
  id: string;
  source: string;
  time: string;
  timestamp: number;
  title: string;
  snippet: string;
  impact: Impact;
  category: NewsCategory;
}

// --- LIVE NEWS GENERATOR ENGINE ---
const SOURCES = [
  'ESPN',
  'Bleacher Report',
  'Shams Charania',
  'Woj Bomb',
  'CTX Analytics',
  'HoopsHype',
  'Forbes Sports',
];

const PLAYERS = [
  'Jokic',
  'Luka',
  'Giannis',
  'Shai',
  'Embiid',
  'Tatum',
  'Wemby',
  'Curry',
  'LeBron',
  'Durant',
  'Booker',
  'Ant Edwards',
  'Brunson',
];

const TEAMS = ['Lakers', 'Warriors', 'Celtics', 'Knicks', 'Heat', 'Suns', 'Bucks'];

const TEMPLATES = [
  {
    title: '{player} drops 40 points in dominant win',
    snippet:
      'Massive buy volume detected for {player} following a masterclass performance. Analysts predict a 5% breakout.',
    impact: 'POSITIVE',
    category: 'PLAYER',
  },
  {
    title: '{player} suffers ankle sprain, exits game',
    snippet:
      'Panic selling hitting {player} stocks after injury scare. MRI scheduled for tomorrow morning.',
    impact: 'NEGATIVE',
    category: 'PLAYER',
  },
  {
    title: 'Trade Rumors: {player} to {team}?',
    snippet:
      'Insider reports suggest {team} are preparing a massive package for {player}. Volatility expected.',
    impact: 'HIGH VOLATILITY',
    category: 'TRADE',
  },
  {
    title: '{team} announce new crypto partnership',
    snippet:
      'Institutional money flowing into {team}-based assets following major sponsorship announcement.',
    impact: 'POSITIVE',
    category: 'INDUSTRY',
  },
  {
    title: 'Market Analysis: Defense is Undervalued',
    snippet:
      'CTX Analytics report shows defensive anchors are trading at a discount. Look for value in Gobert and Bam.',
    impact: 'NEUTRAL',
    category: 'INDUSTRY',
  },
  {
    title: '{player} signs massive extension',
    snippet: "Long-term security boosts {player}'s stock stability. A safe hold for conservative portfolios.",
    impact: 'POSITIVE',
    category: 'PLAYER',
  },
  {
    title: 'League investigation into {team}',
    snippet: 'Rumors of tampering penalties causing a dip in {team} related assets.',
    impact: 'NEGATIVE',
    category: 'INDUSTRY',
  },
];

const pick = <T,>(arr: T[]): T => arr[Math.floor(Math.random() * arr.length)];

const generateNewsItem = (): NewsItem => {
  const template = pick(TEMPLATES);
  const player = pick(PLAYERS);
  const team = pick(TEAMS);

  const title = template.title.replace('{player}', player).replace('{team}', team);
  const snippet = template.snippet.replace('{player}', player).replace('{team}', team);

  return {
    id: Math.random().toString(36).slice(2, 11),
    source: pick(SOURCES),
    time: 'Just now',
    timestamp: Date.now(),
    title,
    snippet,
    impact: template.impact as Impact,
    category: template.category as NewsCategory,
  };
};

export default function NewsPage() {
  const router = useRouter();
  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

  const token = useMemo(() => getAuthToken(), []);
  const isGuest = !token;

  // ✅ derived UI values (no setState in effects)
  const userName = useMemo(() => {
    if (isGuest) return 'Guest Trader';
    const user = getAuthUser();
    return user?.name || 'Trader';
  }, [isGuest]);

  const isAdmin = useMemo(() => {
    if (isGuest) return false;
    const user = getAuthUser();
    return user?.role === 'ADMIN';
  }, [isGuest]);

  const [balance, setBalance] = useState<number>(0);

  // ✅ balance fetch only for logged in
  useEffect(() => {
    if (isGuest) return;

    const user = getAuthUser();
    if (!user?.id || !token) return;

    const loadBalance = async () => {
      try {
        const res = await fetch(`${API_URL}/market/balance/${user.id}`, {
          headers: { Authorization: `Bearer ${token}` },
          cache: 'no-store',
        });

        if (res.status === 401) {
          clearAuth();
          return;
        }

        const data: unknown = await res.json();
        const balRaw = (data as { balance?: unknown })?.balance;

        const bal = typeof balRaw === 'number' ? balRaw : Number(balRaw || 0);
        setBalance(Number.isFinite(bal) ? bal : 0);
      } catch (e) {
        console.error('News balance fetch error:', e);
      }
    };

    loadBalance();
  }, [API_URL, isGuest, token]);

  const handleLogout = () => clearAuth();

  // --- tabs/search state ---
  const [activeTab, setActiveTab] = useState('ALL NEWS');
  const [searchQuery, setSearchQuery] = useState('');

  // ✅ initial news
  const [news, setNews] = useState<NewsItem[]>(() => {
    return Array.from({ length: 12 }).map((_, i) => {
      const item = generateNewsItem();
      item.timestamp = Date.now() - i * 1000 * 60 * 30;

      const diffMins = Math.floor((Date.now() - item.timestamp) / 60000);
      if (diffMins < 60) item.time = `${diffMins} mins ago`;
      else item.time = `${Math.floor(diffMins / 60)} hours ago`;

      return item;
    });
  });

  // ✅ live updates
  useEffect(() => {
    const interval = setInterval(() => {
      setNews((prev) => [generateNewsItem(), ...prev].slice(0, 50));
    }, 8000);

    return () => clearInterval(interval);
  }, []);

  const displayedNews = useMemo(() => {
    let filtered = news;

    if (activeTab === 'PLAYER UPDATES') filtered = filtered.filter((i) => i.category === 'PLAYER');
    if (activeTab === 'INDUSTRY REPORTS') filtered = filtered.filter((i) => i.category === 'INDUSTRY');
    if (activeTab === 'TRADE RUMORS') filtered = filtered.filter((i) => i.category === 'TRADE');

    if (searchQuery.trim()) {
      const q = searchQuery.toLowerCase();
      filtered = filtered.filter(
        (item) =>
          item.title.toLowerCase().includes(q) ||
          item.snippet.toLowerCase().includes(q) ||
          item.source.toLowerCase().includes(q)
      );
    }

    return filtered;
  }, [news, activeTab, searchQuery]);

  const tabs = ['ALL NEWS', 'PLAYER UPDATES', 'INDUSTRY REPORTS', 'TRADE RUMORS'];

  return (
    <div className="flex h-screen w-full bg-black text-white font-sans overflow-hidden relative">
      <div
        className="absolute inset-0 z-0 opacity-100 pointer-events-none"
        style={{ backgroundImage: "url('/images/carbon-fiber.png')", backgroundSize: 'cover' }}
      />
      <div className="absolute inset-0 z-0 pointer-events-none bg-[radial-gradient(circle_at_center,transparent_0%,#000000_100%)] opacity-80" />

      {/* ✅ SIDEBAR ALWAYS VISIBLE (Guest + Logged in) */}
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
          {/* ✅ MARKET clickable effect */}
          <NavItem href="/dashboard" icon={<LayoutDashboard size={24} />} tooltip="Market" />

          {/* ✅ NEWS active */}
          <NavItem href="/news" icon={<Newspaper size={24} />} active tooltip="News" />

          {/* 🔒 Locked pages for guest */}
          {isGuest ? (
            <>
              <LockedNavItem icon={<Wallet size={24} />} tooltip="Portfolio (Login)" />
              <LockedNavItem icon={<ClipboardList size={24} />} tooltip="Orders (Login)" />
              <LockedNavItem icon={<CreditCard size={24} />} tooltip="Wallet (Login)" />
              <NavItem href="/rankings" icon={<Trophy size={24} />} tooltip="Rankings" />
              <LockedNavItem icon={<Settings size={24} />} tooltip="Settings (Login)" />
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
              className="cursor-pointer hover:text-brand-orange transition-colors"
              title="Logout"
            >
              <LogOut size={24} className="text-gray-500" />
            </div>
          )}
        </div>
      </aside>

      {/* MAIN */}
      <main className="flex-1 flex flex-col relative z-10 overflow-hidden">
        {/* HEADER */}
        <header className="h-16 flex items-center justify-between px-8 border-b border-white/5 bg-black/40 backdrop-blur-sm shrink-0">
          {/* ✅ LEFT: BACK BUTTON */}
          <div className="flex items-center gap-4">
            <button
              onClick={() => router.back()}
              className="w-10 h-10 rounded-full bg-brand-orange/20 border border-brand-orange/40 flex items-center justify-center hover:bg-brand-orange/30 hover:border-brand-orange/60 transition-all"
              title="Back"
            >
              <ArrowLeft size={18} className="text-brand-orange" />
            </button>

            <div className="relative w-[420px]">
              <Search className="absolute left-4 top-2.5 text-gray-500" size={18} />
              <input
                type="text"
                placeholder="Search news..."
                value={searchQuery}
                onChange={(e) => setSearchQuery(e.target.value)}
                className="w-full bg-[#1E1E1E] rounded-full py-1.5 pl-12 pr-4 text-sm text-white placeholder-gray-500 outline-none border border-white/10 focus:border-brand-orange/50 transition-all"
              />
            </div>
          </div>

          {/* RIGHT */}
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

              <div className="w-10 h-10 rounded-full overflow-hidden border border-brand-orange/50 bg-brand-orange/10 relative">
                <Image src={USER_LOGO_IMG} alt="User" fill className="object-cover" />
              </div>
            </div>
          )}
        </header>

        {/* CONTENT */}
        <div className="flex-1 p-6 flex flex-col gap-6 overflow-hidden w-full max-w-6xl mx-auto">
          <div className="shrink-0 flex flex-col items-center justify-center gap-6 mt-2">
            <h1 className="font-agency text-6xl font-bold text-[#FF8A00] tracking-wide drop-shadow-[0_4px_10px_rgba(255,138,0,0.3)] uppercase">
              News Feed
            </h1>

            <div className="flex flex-wrap gap-4 justify-center">
              {tabs.map((tab) => (
                <button
                  key={tab}
                  onClick={() => setActiveTab(tab)}
                  className={`px-8 py-3 rounded-xl font-agency font-bold text-lg tracking-widest uppercase transition-all shadow-lg border border-transparent
                  ${
                    activeTab === tab
                      ? 'bg-[#FF8A00] text-black shadow-[0_0_15px_rgba(255,138,0,0.4)] scale-105 border-brand-orange'
                      : 'bg-[#1E1E1E] text-gray-400 hover:text-white hover:bg-[#252525] hover:border-white/10'
                  }`}
                >
                  {tab}
                </button>
              ))}
            </div>
          </div>

          <div className="flex-1 bg-[#0a0a0a]/60 backdrop-blur-sm rounded-3xl border border-white/5 overflow-hidden flex flex-col shadow-2xl relative">
            <div className="flex-1 overflow-y-auto custom-scrollbar p-6">
              <div className="flex flex-col gap-4">
                <AnimatePresence>
                  {displayedNews.length > 0 ? (
                    displayedNews.map((item) => (
                      <motion.div
                        key={item.id}
                        initial={{ opacity: 0, y: 20 }}
                        animate={{ opacity: 1, y: 0 }}
                        exit={{ opacity: 0, scale: 0.95 }}
                        transition={{ duration: 0.3 }}
                        className="bg-[#111] rounded-2xl border border-white/10 p-6 shadow-xl hover:border-white/20 transition-all group relative overflow-hidden shrink-0"
                      >
                        <div
                          className={`absolute top-0 left-0 w-1 h-full opacity-0 group-hover:opacity-100 transition-opacity
                          ${
                            item.impact === 'POSITIVE'
                              ? 'bg-[#00FF00]'
                              : item.impact === 'NEGATIVE'
                              ? 'bg-[#FF3B30]'
                              : item.impact === 'HIGH VOLATILITY'
                              ? 'bg-[#FF8A00]'
                              : 'bg-gray-500'
                          }`}
                        />

                        <div className="flex justify-between items-start mb-2">
                          <div className="text-xs text-gray-500 font-mono flex items-center gap-2">
                            <span className="text-[#FF8A00] font-bold">{item.source}</span>
                            <span>•</span>
                            <span>{item.time}</span>
                          </div>

                          <span
                            className={`text-[10px] font-bold px-2 py-1 rounded border uppercase tracking-wider
                            ${
                              item.impact === 'POSITIVE'
                                ? 'border-[#00FF00]/30 text-[#00FF00] bg-[#00FF00]/10'
                                : item.impact === 'NEGATIVE'
                                ? 'border-[#FF3B30]/30 text-[#FF3B30] bg-[#FF3B30]/10'
                                : item.impact === 'HIGH VOLATILITY'
                                ? 'border-[#FF8A00]/30 text-[#FF8A00] bg-[#FF8A00]/10'
                                : 'border-gray-500/30 text-gray-400 bg-gray-500/10'
                            }`}
                          >
                            IMPACT: {item.impact}
                          </span>
                        </div>

                        <h3 className="font-agency text-3xl font-bold text-white mb-2 group-hover:text-[#FF8A00] transition-colors tracking-wide">
                          {item.title}
                        </h3>

                        <p className="text-gray-400 text-sm leading-relaxed font-sans">{item.snippet}</p>
                      </motion.div>
                    ))
                  ) : (
                    <div className="text-center text-gray-500 py-10 font-mono">
                      No news found for this category.
                    </div>
                  )}
                </AnimatePresence>
              </div>
            </div>
          </div>

          {isGuest && (
            <div className="text-center text-gray-500 text-xs font-mono italic">
              Guest mode: View-only News. Login to start trading.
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
          active
            ? 'bg-white/5 border border-white/10 shadow-[0_0_15px_rgba(255,138,0,0.15)]'
            : 'hover:bg-white/5'
        } hover:scale-105`}
      >
        <div className={`${active ? 'text-brand-orange' : 'text-gray-500 group-hover:text-gray-200'}`}>
          {icon}
        </div>

        {/* ✅ hover hint glow */}
        <div className="absolute inset-0 rounded-xl opacity-0 group-hover:opacity-100 transition-opacity pointer-events-none shadow-[0_0_25px_rgba(255,138,0,0.12)]" />
      </div>
    </Link>
  );
}

function LockedNavItem({ icon, tooltip }: { icon: React.ReactNode; tooltip?: string }) {
  return (
    <div
      title={tooltip || 'Login required'}
      className="relative cursor-not-allowed p-3 rounded-xl transition-all duration-300 group opacity-60"
    >
      <div className="text-gray-600">{icon}</div>

      {/* 🔒 small lock badge */}
      <div className="absolute -bottom-1 -right-1 w-5 h-5 rounded-full bg-black border border-white/10 flex items-center justify-center">
        <Lock size={12} className="text-brand-orange" />
      </div>
    </div>
  );
}
