// apps/web/app/orders/page.tsx
'use client';

import React, { useEffect, useMemo, useRef, useState } from 'react';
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
  Check,
  ArrowUpRight,
  CreditCard,
  ShieldAlert,
  ArrowLeft,
  Clock,
  XCircle,
} from 'lucide-react';

import { getAuthToken, getAuthUser, clearAuth, isAdminUser } from '@/lib/auth';
import { fetchLeaderboard, Player } from '@/lib/api';
import { USER_LOGO_IMG, getPlayerImageSmart, PLAYER_FALLBACK_IMG } from '@/lib/assets';

type TradeSide = 'BUY' | 'SELL';

interface BackendTrade {
  id: number | string;
  playerId?: string;
  assetId?: string;
  type?: TradeSide;
  side?: TradeSide;
  quantity?: number | string;
  price?: number | string;
  timestamp?: string;
  createdAt?: string;
}

interface BackendPendingOrder {
  id: number | string;
  playerId?: string;
  assetId?: string;
  type?: TradeSide;
  side?: TradeSide;
  quantity?: number | string;
  targetPrice?: number | string;
  status?: string;
  createdAt?: string;
  player?: { id?: string; name?: string; symbol?: string };
}

interface OrderRow {
  rowKey: string;
  assetId: string;
  side: TradeSide;
  quantity: number;
  price: number;
  timestamp: string;
}

interface PendingRow {
  rowKey: string;
  orderId: string;
  assetId: string;
  side: TradeSide;
  quantity: number;
  targetPrice: number;
  timestamp: string;
  status: string;
}

function safeNumber(val: unknown, fallback = 0): number {
  if (typeof val === 'number' && Number.isFinite(val)) return val;
  const n = Number(val);
  return Number.isFinite(n) ? n : fallback;
}

export default function OrdersPage() {
  const router = useRouter();

  const [orders, setOrders] = useState<OrderRow[]>([]);
  const [pending, setPending] = useState<PendingRow[]>([]);

  const [loading, setLoading] = useState(true);
  const [loadingPending, setLoadingPending] = useState(true);

  const [userName, setUserName] = useState('Guest Trader');
  const [balance, setBalance] = useState(0);
  const [isAdmin, setIsAdmin] = useState(false);

  const [players, setPlayers] = useState<Player[]>([]);

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

  const playerMap = useMemo(() => {
    const map = new Map<string, Player>();
    for (const p of players) map.set(String(p.id), p);
    return map;
  }, [players]);

  const refreshTimerRef = useRef<NodeJS.Timeout | null>(null);

  const fetchAllData = async () => {
    const token = getAuthToken();
    const user = getAuthUser();

    if (!token || !user?.id) {
      router.push('/login');
      return;
    }

    setUserName(user.name || 'Trader');
    setIsAdmin(isAdminUser());

    try {
      // ✅ Load all players
      const allPlayers = await fetchLeaderboard();
      setPlayers(allPlayers);

      // ✅ Pending Orders
      setLoadingPending(true);
      const resPending = await fetch(`${API_URL}/market/orders/pending/${user.id}`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });

      if (resPending.status === 401) {
        clearAuth();
        return;
      }

      const pendingJson: unknown = await resPending.json().catch(() => []);
      const pendingArray: BackendPendingOrder[] = Array.isArray(pendingJson)
        ? (pendingJson as BackendPendingOrder[])
        : [];

      const normalizedPending: PendingRow[] = pendingArray.map((o, idx) => {
        const assetId = String(o.playerId || o.assetId || o.player?.id || 'UNKNOWN');
        const side = (o.type || o.side || 'BUY') as TradeSide;

        const qty = safeNumber(o.quantity, 0);
        const target = safeNumber(o.targetPrice, 0);
        const created = o.createdAt ? new Date(o.createdAt).toISOString() : new Date().toISOString();

        const orderId = String(o.id ?? '0');
        const rowKey = `${orderId}-${assetId}-${created}-${idx}`;

        return {
          rowKey,
          orderId,
          assetId,
          side,
          quantity: qty,
          targetPrice: target,
          timestamp: created,
          status: String(o.status || 'PENDING'),
        };
      });

      normalizedPending.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      setPending(normalizedPending);

      // ✅ Trades history
      setLoading(true);
      const res = await fetch(`${API_URL}/market/orders/${user.id}`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });

      if (res.status === 401) {
        clearAuth();
        return;
      }

      const data: unknown = await res.json().catch(() => []);
      const tradesArray: BackendTrade[] = Array.isArray(data) ? (data as BackendTrade[]) : [];

      const normalizedTrades: OrderRow[] = tradesArray.map((t, index) => {
        const assetId = String(t.playerId || t.assetId || 'UNKNOWN');
        const side = (t.type || t.side || 'BUY') as TradeSide;

        const quantity = safeNumber(t.quantity, 0);
        const price = safeNumber(t.price, 0);

        const rawTime = t.timestamp || t.createdAt;
        const timestamp = rawTime ? new Date(rawTime).toISOString() : new Date().toISOString();

        const safeId = String(t.id ?? '0');
        const rowKey = `${safeId}-${assetId}-${timestamp}-${index}`;

        return { rowKey, assetId, side, quantity, price, timestamp };
      });

      normalizedTrades.sort((a, b) => new Date(b.timestamp).getTime() - new Date(a.timestamp).getTime());
      setOrders(normalizedTrades);

      // ✅ Balance
      const resBalance = await fetch(`${API_URL}/market/balance/${user.id}`, {
        headers: { Authorization: `Bearer ${token}` },
        cache: 'no-store',
      });

      if (resBalance.status === 401) {
        clearAuth();
        return;
      }

      if (resBalance.ok) {
        const balRaw: unknown = await resBalance.json().catch(() => ({}));
        const bal = safeNumber((balRaw as { balance?: unknown })?.balance, 0);
        setBalance(bal);
      }
    } catch {
      setOrders([]);
      setPending([]);
    } finally {
      setLoading(false);
      setLoadingPending(false);
    }
  };

  const cancelPendingOrder = async (orderId: string) => {
    const token = getAuthToken();
    const user = getAuthUser();

    if (!token || !user?.id) {
      router.push('/login');
      return;
    }

    try {
      const res = await fetch(`${API_URL}/market/order/cancel/${orderId}`, {
        method: 'POST',
        headers: { Authorization: `Bearer ${token}` },
      });

      if (res.status === 401) {
        clearAuth();
        return;
      }

      if (!res.ok) {
        // silent fail
        return;
      }

      // ✅ refresh list instantly (no full flicker)
      await fetchAllData();
    } catch {
      // ignore
    }
  };

  useEffect(() => {
    fetchAllData();

    // ✅ smoother auto-refresh (no flicker)
    refreshTimerRef.current = setInterval(() => {
      fetchAllData();
    }, 7000); // slightly slower

    return () => {
      if (refreshTimerRef.current) clearInterval(refreshTimerRef.current);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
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
          <Image src="/images/logo.png" alt="CTX" width={64} height={64} className="w-16 hover:scale-105 transition-transform" />
        </Link>

        <div className="flex flex-col gap-6 flex-1 w-full items-center overflow-y-auto scrollbar-hide">
          <NavItem href="/dashboard" icon={<LayoutDashboard size={24} />} />
          <NavItem href="/news" icon={<Newspaper size={24} />} />
          <NavItem href="/portfolio" icon={<Wallet size={24} />} />
          <NavItem href="/orders" icon={<ClipboardList size={24} />} active />
          <NavItem href="/wallet" icon={<CreditCard size={24} />} />
          <NavItem href="/rankings" icon={<Trophy size={24} />} />
          <NavItem href="/settings" icon={<Settings size={24} />} />
        </div>

        <div className="mt-4 mb-2 flex flex-col items-center gap-6 shrink-0">
          {isAdmin && <NavItem href="/admin" icon={<ShieldAlert size={24} />} />}

          <div onClick={() => clearAuth()} className="cursor-pointer hover:text-brand-orange transition-colors" title="Log out">
            <LogOut size={24} className="text-gray-500" />
          </div>
        </div>
      </aside>

      {/* MAIN CONTENT */}
      <main className="flex-1 flex flex-col relative z-10 overflow-hidden bg-[#0a0a0a]/80">
        <header className="h-16 flex items-center justify-between px-8 border-b border-white/5 bg-black/40 backdrop-blur-sm shrink-0">
          <div className="relative w-[400px]">
            <Search className="absolute left-4 top-2.5 text-gray-500" size={18} />
            <input
              type="text"
              placeholder="Search orders..."
              className="w-full bg-[#1E1E1E] rounded-full py-1.5 pl-12 pr-4 text-sm text-white border border-white/10 focus:border-brand-orange/50 transition-all outline-none"
            />
          </div>

          <div className="flex items-center gap-3">
            <div className="text-right hidden md:block">
              <div className="font-agency text-lg tracking-wide">{userName}</div>
              <div className="text-xs text-gray-500 font-mono">
                ${balance.toLocaleString(undefined, { minimumFractionDigits: 2 })} Balance
              </div>
            </div>

            <div className="w-10 h-10 rounded-full overflow-hidden border border-brand-orange/50 bg-black/30 relative">
              <Image src={USER_LOGO_IMG} alt="User" fill className="object-cover" />
            </div>
          </div>
        </header>

        <div className="flex-1 p-8 flex flex-col gap-6 overflow-hidden">
          <div className="flex items-center gap-4 shrink-0">
            <Link
              href="/dashboard"
              className="p-2 rounded-full bg-brand-orange/20 border border-brand-orange/50 hover:bg-brand-orange/30 transition-colors group"
              title="Back"
            >
              <ArrowLeft size={24} className="text-brand-orange group-hover:text-white" />
            </Link>

            <h1 className="font-agency text-6xl font-bold text-[#FF8A00] tracking-wide drop-shadow-lg uppercase">
              Order History
            </h1>
          </div>

          {/* OPEN ORDERS */}
          <div className="bg-[#111] rounded-2xl border border-white/10 overflow-hidden shadow-xl shrink-0">
            <div className="bg-[#1E1E1E] px-6 py-3 border-b border-white/5">
              <h3 className="font-agency text-gray-300 font-bold text-2xl tracking-wide uppercase">
                Open Orders (Pending)
              </h3>
            </div>

            {loadingPending ? (
              <div className="p-8 text-gray-500 italic text-sm font-mono animate-pulse">Loading open orders...</div>
            ) : pending.length === 0 ? (
              <div className="p-8 text-gray-500 italic text-sm font-mono">No open limit orders.</div>
            ) : (
              <div className="p-2">
                {pending.map((o) => {
                  const p = playerMap.get(String(o.assetId));
                  const name = p?.name || o.assetId;
                  const symbol = p?.symbol || o.assetId;

                  const image = p ? getPlayerImageSmart({ name: p.name, symbol: p.symbol }) : PLAYER_FALLBACK_IMG;

                  const slug = p?.name ? p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') : o.assetId;

                  return (
                    <div key={o.rowKey} className="block">
                      <Link href={`/asset/${slug}`} className="block">
                        <div className="flex items-center justify-between p-4 hover:bg-[#1A1A1A] rounded-xl transition-colors border-b border-white/5 last:border-0 group">
                          <div className="flex items-center gap-6">
                            <div className="w-8 h-8 rounded-full flex items-center justify-center bg-white/5 border border-white/10 text-gray-300">
                              <Clock size={16} />
                            </div>

                            <div className="w-12 h-12 rounded-full bg-gray-900 overflow-hidden border border-white/10 relative">
                              <Image src={image} alt={name} fill className="object-cover" />
                            </div>

                            <div className="flex flex-col">
                              <span className="font-sans font-bold text-white text-lg uppercase">{name}</span>
                              <span className="text-[10px] text-gray-500 font-mono">{symbol}</span>
                            </div>

                            <span
                              className={`font-bold text-xs px-2 py-0.5 rounded tracking-wide ${
                                o.side === 'BUY' ? 'bg-[#00FF00]/10 text-[#00FF00]' : 'bg-[#FF3B30]/10 text-[#FF3B30]'
                              }`}
                            >
                              {o.side} LIMIT
                            </span>

                            <span className="text-[10px] font-mono text-gray-500">{o.quantity} Shares</span>
                          </div>

                          <div className="flex items-center gap-6">
                            <div className="text-right">
                              <div className="text-white font-mono font-bold text-lg">${o.targetPrice.toFixed(2)}</div>
                              <div className="text-[10px] text-gray-500 font-mono">Target Price</div>
                            </div>

                            <div className="text-right">
                              <div className="text-gray-300 font-mono text-sm">{new Date(o.timestamp).toLocaleDateString()}</div>
                              <div className="text-[10px] text-gray-500 font-mono uppercase">{o.status}</div>
                            </div>

                            {/* ✅ CANCEL BUTTON */}
                            <button
                              type="button"
                              onClick={(e) => {
                                e.preventDefault();
                                e.stopPropagation();
                                cancelPendingOrder(o.orderId);
                              }}
                              className="opacity-0 group-hover:opacity-100 transition-opacity text-gray-600 hover:text-red-500"
                              title="Cancel Order"
                            >
                              <XCircle size={18} />
                            </button>
                          </div>
                        </div>
                      </Link>
                    </div>
                  );
                })}
              </div>
            )}
          </div>

          {/* TRADE HISTORY */}
          <div className="flex-1 bg-[#111] rounded-2xl border border-white/10 overflow-hidden shadow-xl flex flex-col min-h-0">
            <div className="bg-[#1E1E1E] px-6 py-3 border-b border-white/5 shrink-0">
              <h3 className="font-agency text-gray-300 font-bold text-2xl tracking-wide uppercase">
                Trade History
              </h3>
            </div>

            <div className="flex-1 overflow-y-auto custom-scrollbar p-2">
              {loading ? (
                <div className="text-center p-10 text-gray-500 font-mono animate-pulse">Loading orders...</div>
              ) : orders.length === 0 ? (
                <div className="text-center p-10 text-gray-500 font-mono">No trades executed yet.</div>
              ) : (
                orders.map((trade) => {
                  const p = playerMap.get(String(trade.assetId));
                  const name = p?.name || trade.assetId;
                  const symbol = p?.symbol || trade.assetId;

                  const image = p ? getPlayerImageSmart({ name: p.name, symbol: p.symbol }) : PLAYER_FALLBACK_IMG;

                  const slug = p?.name ? p.name.toLowerCase().replace(/[^a-z0-9]+/g, '-') : trade.assetId;

                  return (
                    <Link key={trade.rowKey} href={`/asset/${slug}`} className="block">
                      <div className="flex items-center justify-between p-4 hover:bg-[#1A1A1A] rounded-xl transition-colors border-b border-white/5 last:border-0 group">
                        <div className="flex items-center gap-6">
                          <div
                            className={`w-8 h-8 rounded-full flex items-center justify-center ${
                              trade.side === 'BUY' ? 'bg-[#00FF00]/10 text-[#00FF00]' : 'bg-[#FF3B30]/10 text-[#FF3B30]'
                            }`}
                          >
                            {trade.side === 'BUY' ? <Check size={16} strokeWidth={3} /> : <ArrowUpRight size={16} strokeWidth={3} />}
                          </div>

                          <div className="w-12 h-12 rounded-full bg-gray-900 overflow-hidden border border-white/10 relative">
                            <Image src={image} alt={name} fill className="object-cover" />
                          </div>

                          <div className="flex flex-col">
                            <span className="font-sans font-bold text-white text-lg uppercase">{name}</span>
                            <span className="text-[10px] text-gray-500 font-mono">{symbol}</span>
                          </div>

                          <span
                            className={`font-bold text-xs px-2 py-0.5 rounded tracking-wide ${
                              trade.side === 'BUY' ? 'bg-[#00FF00]/10 text-[#00FF00]' : 'bg-[#FF3B30]/10 text-[#FF3B30]'
                            }`}
                          >
                            {trade.side}
                          </span>
                        </div>

                        <div className="flex items-center gap-8">
                          <span className="text-gray-500 font-mono text-sm">{new Date(trade.timestamp).toLocaleDateString()}</span>
                          <div className="text-right">
                            <div className="text-white font-mono font-bold text-lg">${Number(trade.price).toFixed(2)}</div>
                            <div className="text-[10px] text-gray-500 font-mono">{trade.quantity} Shares</div>
                          </div>
                        </div>
                      </div>
                    </Link>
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
