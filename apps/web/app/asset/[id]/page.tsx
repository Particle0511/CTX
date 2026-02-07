// apps/web/app/asset/[id]/page.tsx
'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
import Image from 'next/image';
import Link from 'next/link';
import { motion, AnimatePresence } from 'framer-motion';
import { useParams, useRouter } from 'next/navigation';
import {
  LayoutDashboard,
  Newspaper,
  Trophy,
  Wallet,
  Settings,
  LogOut,
  ArrowLeft,
  ClipboardList,
  CreditCard,
  ShieldAlert,
} from 'lucide-react';

import {
  createChart,
  ColorType,
  CrosshairMode,
  IChartApi,
  Time,
  CandlestickData,
  HistogramData,
  ISeriesApi,
  CandlestickSeries,
  HistogramSeries,
} from 'lightweight-charts';

import { fetchLeaderboard, Player } from '@/lib/api';
import { getAuthToken, getAuthUser, isAdminUser, clearAuth } from '@/lib/auth';

import {
  getPlayerImageSmart,
  getTeamLogoByCode,
  PLAYER_FALLBACK_IMG,
  TEAM_FALLBACK_IMG,
  USER_LOGO_IMG,
} from '@/lib/assets';

// --- REAL NBA STATS DATABASE ---
const REAL_PLAYER_STATS: Record<
  string,
  { ppg: string; apg: string; rpg: string; fg: string; threePt: string }
> = {
  SIAKAM: { ppg: '20.2', apg: '3.4', rpg: '6.9', fg: '51.9%', threePt: '38.9%' },
};

const DEFAULT_STATS = {
  ppg: '14.2',
  apg: '3.5',
  rpg: '4.8',
  fg: '44.5%',
  threePt: '34.5%',
};

const getRealStats = (name: string, symbol: string) => {
  if (REAL_PLAYER_STATS[symbol]) return REAL_PLAYER_STATS[symbol];
  const searchKey = name.toUpperCase().replace(/[^A-Z]/g, '');
  for (const key of Object.keys(REAL_PLAYER_STATS)) {
    if (searchKey.includes(key)) return REAL_PLAYER_STATS[key];
  }
  return DEFAULT_STATS;
};

interface AssetPlayer extends Player {
  stats?: { ppg: string; apg: string; rpg: string; fg: string; threePt: string };
}

function generateLiveData(currentPrice: number) {
  const candles: CandlestickData<Time>[] = [];
  const volumes: HistogramData<Time>[] = [];

  const now = Math.floor(Date.now() / 1000);
  let time = now - 60 * 60;
  let price = currentPrice;

  for (let i = 0; i < 60; i++) {
    const volatility = (Math.random() - 0.5) * 0.5;
    const close = i === 59 ? currentPrice : price + volatility;
    const open = price;
    const high = Math.max(open, close) + Math.random() * 0.2;
    const low = Math.min(open, close) - Math.random() * 0.2;

    candles.push({ time: time as Time, open, high, low, close });

    volumes.push({
      time: time as Time,
      value: Math.floor(Math.random() * 10000) + 1000,
      color: close >= open ? 'rgba(0, 255, 0, 0.5)' : 'rgba(255, 59, 48, 0.5)',
    });

    price = close;
    time += 60;
  }

  return { candles, volumes };
}

export default function AssetPage() {
  const router = useRouter();
  const params = useParams();
  const assetId = params?.id as string;

  const [player, setPlayer] = useState<AssetPlayer | null>(null);
  const [candleData, setCandleData] = useState<CandlestickData<Time>[]>([]);
  const [volumeData, setVolumeData] = useState<HistogramData<Time>[]>([]);

  // ✅ only first-load spinner
  const [loading, setLoading] = useState(true);

  const [isAdmin, setIsAdmin] = useState(false);
  const [balance, setBalance] = useState(0);
  const [userName, setUserName] = useState('Trader');

  const [side, setSide] = useState<'BUY' | 'SELL'>('BUY');
  const [orderType, setOrderType] = useState<'MARKET' | 'LIMIT'>('MARKET');

  // ✅ Limit input
  const [limitPrice, setLimitPrice] = useState('');
  const [hasUserEditedLimit, setHasUserEditedLimit] = useState(false);

  // ✅ KEY FIX: if user is currently typing, DO NOT overwrite input
  const limitInputFocusedRef = useRef(false);

  // ✅ reset edit state on player change
  const lastPlayerIdRef = useRef<string>('');

  // ✅ PRICE CHANGE FIX: store last price from previous refresh tick
  const lastPriceRef = useRef<number | null>(null);
  const [liveChangePercent, setLiveChangePercent] = useState(0);

  const [amount, setAmount] = useState('1');
  const [submitting, setSubmitting] = useState(false);
  const [feedback, setFeedback] = useState<{ msg: string; type: 'success' | 'error' } | null>(
    null,
  );

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

  const playerImg = useMemo(
    () => getPlayerImageSmart({ name: player?.name || '', symbol: player?.symbol }),
    [player?.name, player?.symbol],
  );

  const teamLogo = useMemo(() => getTeamLogoByCode(player?.team), [player?.team]);

  const fetchBalance = async () => {
    const token = getAuthToken();
    const user = getAuthUser();
    if (!token || !user?.id) return;

    try {
      const res = await fetch(`${API_URL}/market/balance/${user.id}`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });

      if (res.status === 401) {
        clearAuth();
        return;
      }

      if (res.ok) {
        const data: unknown = await res.json();
        const bal = Number((data as { balance?: unknown })?.balance || 0);
        setBalance(Number.isFinite(bal) ? bal : 0);
      }
    } catch {
      // ignore
    }
  };

  const loadAssetData = async (silent = false) => {
    if (!assetId) return;

    if (!silent) setLoading(true);

    try {
      const allPlayers = await fetchLeaderboard();

      const foundPlayer = allPlayers.find((p) => {
        const slug = p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-');
        return slug === assetId || p.id === assetId;
      });

      if (!foundPlayer) return;

      const current = Number(foundPlayer.currentPrice || 0);

      // ✅ FIX PROFIT/LOSS % (blue mark)
      // compare current tick with last tick
      if (lastPriceRef.current !== null && lastPriceRef.current > 0) {
        const pct = ((current - lastPriceRef.current) / lastPriceRef.current) * 100;
        setLiveChangePercent(Number.isFinite(pct) ? pct : 0);
      } else {
        setLiveChangePercent(0);
      }

      // update for next tick
      lastPriceRef.current = current;

      // ✅ player update
      const stats = getRealStats(foundPlayer.name, foundPlayer.symbol);
      const enriched: AssetPlayer = { ...foundPlayer, stats };
      setPlayer(enriched);

      // ✅ if player changed reset limit field state
      if (lastPlayerIdRef.current !== String(foundPlayer.id)) {
        lastPlayerIdRef.current = String(foundPlayer.id);
        setHasUserEditedLimit(false);
        setLimitPrice('');
        limitInputFocusedRef.current = false;
      }

      // ✅ Limit default set ONLY when:
      // - order type is LIMIT
      // - user did NOT edit
      // - input is not focused
      // - input is empty
      if (
        orderType === 'LIMIT' &&
        !hasUserEditedLimit &&
        !limitInputFocusedRef.current &&
        limitPrice.trim() === '' &&
        current > 0
      ) {
        setLimitPrice(current.toFixed(2));
      }

      // ✅ chart init once
      if (candleData.length === 0) {
        const live = generateLiveData(current);
        setCandleData(live.candles);
        setVolumeData(live.volumes);
      }
    } catch {
      // ignore
    } finally {
      if (!silent) setLoading(false);
    }
  };

  useEffect(() => {
    const token = getAuthToken();
    const user = getAuthUser();

    if (!token || !user?.id) {
      router.push('/login');
      return;
    }

    setIsAdmin(isAdminUser());
    setUserName(user.name || 'Trader');

    // ✅ initial load
    loadAssetData(false);
    fetchBalance();

    // ✅ silent refresh
    const interval = setInterval(() => {
      loadAssetData(true);
      fetchBalance();
    }, 5000);

    return () => clearInterval(interval);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [assetId]);

  // ✅ When switching MARKET -> LIMIT, autofill once if empty and user didn't type
  useEffect(() => {
    if (orderType !== 'LIMIT') return;

    const current = Number(player?.currentPrice || 0);

    if (
      !hasUserEditedLimit &&
      !limitInputFocusedRef.current &&
      limitPrice.trim() === '' &&
      current > 0
    ) {
      setLimitPrice(current.toFixed(2));
    }
  }, [orderType, player?.currentPrice, hasUserEditedLimit, limitPrice]);

  const handleLogout = () => clearAuth();

  const handleOrder = async () => {
    const token = getAuthToken();
    const user = getAuthUser();

    if (!token || !user?.id) {
      router.push('/login');
      return;
    }
    if (!player) return;

    setSubmitting(true);
    setFeedback(null);

    try {
      // ✅ MARKET ORDER
      if (orderType === 'MARKET') {
        const endpoint = side === 'BUY' ? '/market/buy' : '/market/sell';

        const res = await fetch(`${API_URL}${endpoint}`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            playerId: player.id,
            quantity: Number(amount),
          }),
        });

        const data: unknown = await res.json().catch(() => ({}));

        if (!res.ok) {
          setFeedback({
            msg: (data as { message?: string })?.message || 'Order failed',
            type: 'error',
          });
        } else {
          setFeedback({ msg: `${side} Market Successful!`, type: 'success' });
          fetchBalance();
        }

        return;
      }

      // ✅ LIMIT ORDER
      const target = Number.parseFloat(limitPrice);
      const qty = Number.parseFloat(amount);

      if (!Number.isFinite(target) || target <= 0) {
        setFeedback({ msg: 'Invalid limit price', type: 'error' });
        return;
      }
      if (!Number.isFinite(qty) || qty <= 0) {
        setFeedback({ msg: 'Invalid quantity', type: 'error' });
        return;
      }

      const res = await fetch(`${API_URL}/market/order`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          playerId: player.id,
          type: side,
          quantity: qty,
          targetPrice: target,
        }),
      });

      const data: unknown = await res.json().catch(() => ({}));

      if (!res.ok) {
        setFeedback({
          msg: (data as { message?: string })?.message || 'Limit order failed',
          type: 'error',
        });
      } else {
        setFeedback({ msg: `${side} Limit Placed!`, type: 'success' });

        // ✅ IMPORTANT UX: after placing, keep input manual
        setHasUserEditedLimit(true);
      }
    } catch {
      setFeedback({ msg: 'Connection Failed.', type: 'error' });
    } finally {
      setSubmitting(false);
    }
  };

  const currentPrice = Number(player?.currentPrice || 0);
  const priceToUse =
    orderType === 'LIMIT' ? Number.parseFloat(limitPrice || '') || 0 : currentPrice;

  const totalValue = (priceToUse * Number.parseFloat(amount || '0')).toFixed(2);
  const tradingFee = (Number(totalValue) * 0.001).toFixed(2);

  if (loading && !player) {
    return (
      <div className="h-screen w-full bg-black flex items-center justify-center text-white font-agency animate-pulse">
        LOADING...
      </div>
    );
  }

  if (!player && !loading) {
    return (
      <div className="h-screen w-full bg-black flex items-center justify-center text-white font-agency">
        PLAYER NOT FOUND
      </div>
    );
  }

  return (
    <div className="flex h-screen w-full bg-black text-white font-sans overflow-hidden relative">
      <div
        className="absolute inset-0 z-0 opacity-20 pointer-events-none"
        style={{
          backgroundImage: "url('/images/carbon-fiber.png')",
          backgroundSize: 'cover',
        }}
      />

      {/* SIDEBAR */}
      <aside className="w-24 flex flex-col items-center py-6 border-r border-white/10 bg-[#0a0a0a]/90 backdrop-blur-md z-20 shrink-0 h-full">
        <Link href="/" className="mb-8">
          <Image
            src="/images/logo.png"
            alt="CTX"
            width={64}
            height={64}
            sizes="100vw"
            className="w-16 hover:scale-105 transition-transform"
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
          {isAdmin && <NavItem href="/admin" icon={<ShieldAlert size={24} />} />}

          <div
            onClick={handleLogout}
            className="cursor-pointer hover:text-brand-orange transition-colors"
            title="Log out"
          >
            <LogOut size={24} className="text-gray-500" />
          </div>
        </div>
      </aside>

      {/* MAIN */}
      <main className="flex-1 flex flex-col relative z-10 overflow-hidden bg-[#0a0a0a]">
        <header className="h-16 flex items-center justify-between px-8 border-b border-white/5 bg-black/40 backdrop-blur-sm shrink-0">
          <div className="flex items-center gap-4">
            <Link
              href="/dashboard"
              className="p-2 rounded-full bg-brand-orange/20 border border-brand-orange/50 hover:bg-brand-orange/30 transition-colors group"
              title="Back"
            >
              <ArrowLeft size={20} className="text-brand-orange group-hover:text-white transition-colors" />
            </Link>
          </div>

          {/* Center */}
          <div className="absolute left-1/2 -translate-x-1/2 flex items-center gap-4 hidden lg:flex">
            <div className="w-10 h-10 rounded-full bg-gray-800 overflow-hidden border border-white/20 relative">
              <Image
                src={playerImg || PLAYER_FALLBACK_IMG}
                alt={player?.name || 'Player'}
                fill
                sizes="100vw"
                className="object-cover"
              />
            </div>

            <div>
              <h2 className="font-agency text-3xl font-bold tracking-wide text-white leading-none mt-1 uppercase">
                {player?.name}
              </h2>

              <div className="flex items-center gap-2 text-xs">
                <span className={`${liveChangePercent >= 0 ? 'text-[#00FF00]' : 'text-[#FF3B30]'} font-mono`}>
                  {liveChangePercent > 0 ? '+' : ''}
                  {liveChangePercent.toFixed(2)}%
                </span>

                <span className="text-white font-mono font-bold">
                  ${(player?.currentPrice || 0).toFixed(2)}
                </span>
              </div>
            </div>
          </div>

          {/* Right */}
          <div className="hidden md:flex items-center gap-4">
            <div className="w-9 h-9 rounded-full bg-[#111] border border-white/10 overflow-hidden relative">
              <Image
                src={teamLogo || TEAM_FALLBACK_IMG}
                alt={player?.team || 'Team'}
                fill
                sizes="100vw"
                className="object-contain p-1.5"
              />
            </div>

            <div className="text-right">
              <div className="font-agency text-lg tracking-wide uppercase text-[#FF8A00]">
                {userName}
              </div>
              <div className="text-xs text-gray-500 font-mono">
                ${balance.toLocaleString(undefined, { minimumFractionDigits: 2 })} Balance
              </div>
            </div>

            <div className="w-10 h-10 rounded-full overflow-hidden border border-brand-orange/60 bg-brand-orange/10 relative">
              <Image src={USER_LOGO_IMG} alt="User" fill sizes="100vw" className="object-cover" />
            </div>
          </div>
        </header>

        <div className="flex-1 p-4 grid grid-cols-12 gap-4 overflow-hidden h-full">
          {/* CHART AREA */}
          <div className="col-span-12 lg:col-span-9 flex flex-col gap-3 h-full overflow-hidden">
            <div className="flex-1 bg-[#111] rounded-2xl border border-white/10 p-4 flex flex-col shadow-xl overflow-hidden relative z-0 min-h-0">
              <div className="flex justify-between items-center mb-3 shrink-0">
                <div className="flex items-center gap-2">
                  <div className="w-1.5 h-6 bg-brand-orange rounded-full mr-2"></div>
                  <h3 className="font-agency text-2xl font-bold tracking-wide text-white">
                    Price Action
                  </h3>
                </div>
              </div>

              <div className="flex-1 w-full h-full relative border border-white/5 rounded-xl overflow-hidden bg-[#0e0e0e]">
                <TradingViewChart candleData={candleData} volumeData={volumeData} />
              </div>
            </div>

            <div className="h-20 grid grid-cols-5 gap-3 shrink-0">
              <StatBox label="PPG" value={player?.stats?.ppg || '-'} />
              <StatBox label="APG" value={player?.stats?.apg || '-'} />
              <StatBox label="RPG" value={player?.stats?.rpg || '-'} />
              <StatBox label="FG%" value={player?.stats?.fg || '-'} />
              <StatBox label="3P%" value={player?.stats?.threePt || '-'} />
            </div>
          </div>

          {/* TRADE PANEL */}
          <div className="col-span-12 lg:col-span-3 flex flex-col gap-3 h-full overflow-hidden">
            <div className="bg-[#111] rounded-2xl border border-white/10 p-4 shrink-0 relative overflow-visible shadow-xl mt-8">
              <div className="absolute top-0 left-0 w-full h-16 bg-gradient-to-b from-brand-orange/20 to-transparent z-0 rounded-t-2xl"></div>

              <div className="absolute top-4 right-4 w-24 h-24 z-20 pointer-events-none">
                <div className="relative w-full h-full">
                  <div className="absolute top-2 right-4 w-20 h-20 opacity-30 z-0">
                    <Image
                      src={teamLogo || TEAM_FALLBACK_IMG}
                      alt="Team"
                      fill
                      sizes="100vw"
                      className="object-contain"
                    />
                  </div>

                  <div className="absolute inset-0 rounded-full border-4 border-[#111] bg-[#1a1a1a] shadow-2xl overflow-hidden z-20">
                    <Image
                      src={playerImg || PLAYER_FALLBACK_IMG}
                      alt={player?.name || 'Player'}
                      fill
                      sizes="100vw"
                      className="object-cover"
                    />
                  </div>
                </div>
              </div>

              <div className="mt-1 z-10 w-full relative pr-28">
                <h1 className="font-agency font-bold tracking-wide text-[#FF8A00] leading-tight mb-1 uppercase">
                  <span className="block text-[30px] truncate">{player?.name}</span>
                </h1>

                <span className="text-gray-500 font-bold text-[10px] tracking-wider uppercase block mt-1">
                  {player?.team} • {player?.symbol}
                </span>

                <div className="flex items-center gap-2 mt-3 mb-4">
                  <span className="text-white font-mono font-bold text-2xl">
                    ${(player?.currentPrice || 0).toFixed(2)}
                  </span>

                  <span
                    className={`bg-[#00FF00]/10 ${
                      liveChangePercent >= 0 ? 'text-[#00FF00]' : 'text-[#FF3B30]'
                    } font-mono font-bold text-[10px] px-1.5 py-0.5 rounded`}
                  >
                    {liveChangePercent > 0 ? '+' : ''}
                    {liveChangePercent.toFixed(2)}%
                  </span>
                </div>

                <div className="flex w-full gap-2">
                  <button
                    onClick={() => setSide('BUY')}
                    className={`flex-1 py-2.5 rounded-lg font-bold text-xs tracking-wide transition-all ${
                      side === 'BUY'
                        ? 'bg-[#00FF00] text-black shadow-[0_0_15px_rgba(0,255,0,0.3)]'
                        : 'bg-[#1E1E1E] text-gray-500 border border-white/5'
                    }`}
                  >
                    BUY
                  </button>

                  <button
                    onClick={() => setSide('SELL')}
                    className={`flex-1 py-2.5 rounded-lg font-bold text-xs tracking-wide transition-all ${
                      side === 'SELL'
                        ? 'bg-[#FF3B30] text-white shadow-[0_0_15px_rgba(255,59,48,0.3)]'
                        : 'bg-[#1E1E1E] text-gray-500 border border-white/5'
                    }`}
                  >
                    SELL
                  </button>
                </div>
              </div>
            </div>

            <div className="flex-1 bg-[#111] rounded-2xl border border-white/10 p-4 flex flex-col shadow-xl min-h-0 overflow-y-auto custom-scrollbar">
              <div className="flex gap-4 mb-4 px-1 shrink-0 border-b border-white/5 pb-1">
                <button
                  onClick={() => setOrderType('MARKET')}
                  className={`text-[10px] font-bold tracking-widest uppercase transition-all relative pb-2 ${
                    orderType === 'MARKET' ? 'text-brand-orange' : 'text-gray-500 hover:text-white'
                  }`}
                >
                  Market
                  {orderType === 'MARKET' && (
                    <motion.div layoutId="underline" className="absolute bottom-0 left-0 right-0 h-[2px] bg-brand-orange" />
                  )}
                </button>

                <button
                  onClick={() => setOrderType('LIMIT')}
                  className={`text-[10px] font-bold tracking-widest uppercase transition-all relative pb-2 ${
                    orderType === 'LIMIT' ? 'text-brand-orange' : 'text-gray-500 hover:text-white'
                  }`}
                >
                  Limit
                  {orderType === 'LIMIT' && (
                    <motion.div layoutId="underline" className="absolute bottom-0 left-0 right-0 h-[2px] bg-brand-orange" />
                  )}
                </button>
              </div>

              <div className="flex flex-col gap-3">
                <AnimatePresence>
                  {feedback && (
                    <motion.div
                      initial={{ opacity: 0, y: -10 }}
                      animate={{ opacity: 1, y: 0 }}
                      exit={{ opacity: 0 }}
                      className={`text-center py-2 rounded text-xs font-bold uppercase tracking-wider ${
                        feedback.type === 'success'
                          ? 'bg-green-500/20 text-green-500'
                          : 'bg-red-500/20 text-red-500'
                      }`}
                    >
                      {feedback.msg}
                    </motion.div>
                  )}
                </AnimatePresence>

                <AnimatePresence>
                  {orderType === 'LIMIT' && (
                    <motion.div
                      initial={{ opacity: 0, height: 0 }}
                      animate={{ opacity: 1, height: 'auto' }}
                      exit={{ opacity: 0, height: 0 }}
                      className="overflow-hidden shrink-0"
                    >
                      <div className="bg-[#161616] rounded-xl p-2.5 border border-white/5 relative group focus-within:border-brand-orange/50 transition-colors">
                        <label className="text-[9px] text-gray-500 uppercase font-bold tracking-wider absolute top-1 left-3">
                          Limit Price
                        </label>

                        <input
                          type="text"
                          value={limitPrice}
                          onFocus={() => {
                            limitInputFocusedRef.current = true;
                          }}
                          onBlur={() => {
                            limitInputFocusedRef.current = false;
                          }}
                          onChange={(e) => {
                            setLimitPrice(e.target.value);
                            setHasUserEditedLimit(true);
                          }}
                          className="w-full bg-transparent text-lg font-mono font-bold text-white outline-none pt-3"
                          placeholder="e.g. 120.50"
                        />

                        <span className="text-[10px] text-gray-600 absolute bottom-2.5 right-3 font-bold group-focus-within:text-brand-orange">
                          USD
                        </span>
                      </div>
                    </motion.div>
                  )}
                </AnimatePresence>

                <div className="shrink-0">
                  <div className="flex gap-2">
                    <div className="flex-1 bg-[#161616] rounded-xl p-2.5 border border-white/5 relative group focus-within:border-brand-orange/50 transition-colors">
                      <label className="text-[9px] text-gray-500 uppercase font-bold tracking-wider absolute top-1 left-3">
                        Quantity
                      </label>

                      <input
                        type="text"
                        value={amount}
                        onChange={(e) => setAmount(e.target.value)}
                        className="w-full bg-transparent text-lg font-mono font-bold text-white outline-none pt-3"
                      />

                      <span className="text-[10px] text-gray-600 absolute bottom-2.5 right-3 font-bold group-focus-within:text-brand-orange">
                        SHARES
                      </span>
                    </div>
                  </div>
                </div>

                <div className="space-y-1.5 pt-3 border-t border-white/5 mt-auto">
                  <div className="flex justify-between text-[10px] font-mono text-gray-500">
                    <span>Buying Power</span>
                    <span className={balance < Number(totalValue) ? 'text-red-500' : 'text-[#00FF00]'}>
                      ${balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
                    </span>
                  </div>

                  <div className="flex justify-between text-[10px] font-mono text-gray-500">
                    <span>Est. Fee</span>
                    <span>${tradingFee}</span>
                  </div>

                  <div className="flex justify-between text-sm font-mono text-white pt-1">
                    <span>Est. Total</span>
                    <span className={side === 'BUY' ? 'text-brand-orange' : 'text-[#FF3B30]'}>
                      ${totalValue}
                    </span>
                  </div>
                </div>

                <button
                  onClick={handleOrder}
                  disabled={submitting || (side === 'BUY' && balance < Number(totalValue))}
                  className={`w-full py-3.5 rounded-xl font-agency text-lg font-bold tracking-widest uppercase transition-all shadow-lg mt-1 ${
                    submitting || (side === 'BUY' && balance < Number(totalValue))
                      ? 'opacity-50 cursor-not-allowed'
                      : ''
                  } bg-[#FF8A00] text-black hover:bg-[#ff9f43] shadow-[0_4px_15px_rgba(255,138,0,0.3)]`}
                >
                  {submitting
                    ? 'PROCESSING...'
                    : side === 'BUY'
                    ? orderType === 'LIMIT'
                      ? 'PLACE BUY LIMIT'
                      : 'BUY NOW'
                    : orderType === 'LIMIT'
                    ? 'PLACE SELL LIMIT'
                    : 'SELL NOW'}
                </button>
              </div>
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

// --- SUB-COMPONENTS ---
function NavItem({
  icon,
  active = false,
  href,
}: {
  icon: React.ReactNode;
  active?: boolean;
  href: string;
}) {
  return (
    <Link href={href}>
      <div
        className={`cursor-pointer p-3 rounded-xl transition-all duration-300 group ${
          active
            ? 'bg-white/5 border border-white/10 shadow-[0_0_15px_rgba(255,138,0,0.15)]'
            : 'hover:bg-white/5'
        }`}
      >
        <div className={`${active ? 'text-brand-orange' : 'text-gray-500 group-hover:text-gray-300'}`}>
          {icon}
        </div>
      </div>
    </Link>
  );
}

function StatBox({ label, value }: { label: string; value: string }) {
  return (
    <div className="bg-[#111] rounded-2xl p-2 border border-white/10 flex flex-col items-center justify-center shadow-lg hover:border-white/20 transition-colors">
      <span className="text-gray-500 text-[9px] uppercase font-bold tracking-widest mb-1">{label}</span>
      <span className="font-agency text-2xl font-bold text-white tracking-wide">{value}</span>
    </div>
  );
}

function TradingViewChart({
  candleData,
  volumeData,
}: {
  candleData: CandlestickData<Time>[];
  volumeData: HistogramData<Time>[];
}) {
  const chartContainerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<IChartApi | null>(null);

  const candleSeriesRef = useRef<ISeriesApi<'Candlestick'> | null>(null);
  const volumeSeriesRef = useRef<ISeriesApi<'Histogram'> | null>(null);

  useEffect(() => {
    if (!chartContainerRef.current) return;

    const chart = createChart(chartContainerRef.current, {
      layout: {
        background: { type: ColorType.Solid, color: 'transparent' },
        textColor: '#666',
        attributionLogo: false,
      },
      grid: {
        vertLines: { color: 'rgba(255, 255, 255, 0.02)' },
        horzLines: { color: 'rgba(255, 255, 255, 0.02)' },
      },
      crosshair: { mode: CrosshairMode.Normal },
      rightPriceScale: { borderColor: 'rgba(255, 255, 255, 0.1)' },
      width: chartContainerRef.current.clientWidth,
      height: chartContainerRef.current.clientHeight,
    });

    chartRef.current = chart;

    const candleSeries = chart.addSeries(CandlestickSeries, {
      upColor: '#00FF00',
      downColor: '#FF3B30',
      borderVisible: false,
      wickUpColor: '#00FF00',
      wickDownColor: '#FF3B30',
    });

    const volumeSeries = chart.addSeries(HistogramSeries, {
      priceFormat: { type: 'volume' },
      priceScaleId: '',
    });

    volumeSeries.priceScale().applyOptions({
      scaleMargins: { top: 0.8, bottom: 0 },
    });

    candleSeriesRef.current = candleSeries;
    volumeSeriesRef.current = volumeSeries;

    candleSeries.setData(candleData);
    volumeSeries.setData(volumeData);

    chart.timeScale().fitContent();

    const handleResize = () => {
      if (!chartContainerRef.current || !chartRef.current) return;
      chartRef.current.applyOptions({
        width: chartContainerRef.current.clientWidth,
        height: chartContainerRef.current.clientHeight,
      });
    };

    window.addEventListener('resize', handleResize);

    return () => {
      window.removeEventListener('resize', handleResize);
      chart.remove();
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  useEffect(() => {
    if (!candleSeriesRef.current || !volumeSeriesRef.current) return;
    candleSeriesRef.current.setData(candleData);
    volumeSeriesRef.current.setData(volumeData);
  }, [candleData, volumeData]);

  return <div ref={chartContainerRef} className="w-full h-full" />;
}
