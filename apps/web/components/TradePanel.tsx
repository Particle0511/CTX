'use client';

import { useState, useEffect, useMemo, useCallback } from 'react';
import { useRouter } from 'next/navigation';
import { getAuthToken, getAuthUser, clearAuth } from '@/lib/auth';

interface Player {
  id: string;
  name: string;
  currentPrice: number;
  team: string;
  position: string;
}

export function TradePanel({ player }: { player: Player }) {
  const router = useRouter();

  const API_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

  const [quantity, setQuantity] = useState<number | string>(1);
  const [balance, setBalance] = useState<number>(0);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState('');

  const qtyNumber = useMemo(() => {
    const n = Number(quantity);
    if (!Number.isFinite(n)) return 0;
    return Math.max(0, Math.floor(n));
  }, [quantity]);

  const totalCost = useMemo(() => {
    const val = player.currentPrice * qtyNumber;
    return Number.isFinite(val) ? Number(val.toFixed(2)) : 0;
  }, [player.currentPrice, qtyNumber]);

  const canAfford = balance >= totalCost && totalCost > 0;

  // ✅ Fetch balance from MARKET module
  const fetchBalance = useCallback(async () => {
    try {
      const token = getAuthToken();
      const user = getAuthUser();

      if (!token || !user?.id) return;

      const res = await fetch(`${API_URL}/market/balance/${user.id}`, {
        headers: { Authorization: `Bearer ${token}` },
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
    } catch (err) {
      console.error('Failed to load balance:', err);
    }
  }, [API_URL]);

  useEffect(() => {
    fetchBalance();
  }, [fetchBalance]);

  // ✅ BUY handler
  async function handleBuy() {
    setMessage('');

    if (qtyNumber < 1) {
      setMessage('❌ Quantity must be at least 1');
      return;
    }

    const token = getAuthToken();
    if (!token) {
      setMessage('❌ Session expired. Please login again.');
      router.push('/login');
      return;
    }

    if (!canAfford) {
      setMessage('❌ Insufficient Funds');
      return;
    }

    setLoading(true);

    try {
      const res = await fetch(`${API_URL}/market/buy`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          playerId: player.id, // ✅ backend expects playerId
          quantity: qtyNumber,
        }),
      });

      if (res.status === 401) {
        setMessage('❌ Session expired. Please login again.');
        clearAuth();
        return;
      }

      const data: unknown = await res.json().catch(() => null);

      if (!res.ok) {
        const msg =
          (data as { message?: string })?.message ||
          `Transaction Failed (${res.status})`;
        throw new Error(msg);
      }

      setMessage(`✅ Success! Bought ${qtyNumber} ${player.name}`);

      // ✅ refresh balance + UI
      await fetchBalance();
      router.refresh();

      setTimeout(() => {
        router.push('/portfolio');
      }, 1200);
    } catch (error: unknown) {
      if (error instanceof Error) {
        setMessage(`❌ ${error.message}`);
      } else {
        setMessage('❌ Transaction Failed');
      }
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="bg-gray-900 border border-gray-800 p-6 rounded-3xl h-full flex flex-col justify-between shadow-xl">
      <div>
        <h2 className="text-xl font-bold mb-6 text-gray-200 border-b border-gray-800 pb-4">
          Execute Trade
        </h2>

        <div className="space-y-6">
          <div className="flex justify-between text-sm text-gray-400">
            <span>Buying Power</span>
            <span className={`font-mono font-bold ${canAfford ? 'text-green-400' : 'text-red-500'}`}>
              ${balance.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>

          <div className="bg-black p-4 rounded-xl border border-gray-800 focus-within:border-blue-500 transition">
            <label className="text-xs text-gray-500 uppercase font-bold tracking-wider">
              Quantity
            </label>

            <div className="flex items-center gap-2">
              <input
                type="number"
                min="1"
                value={quantity}
                onChange={(e) => setQuantity(e.target.value)}
                className="w-full bg-transparent text-white text-3xl font-mono focus:outline-none mt-1"
                placeholder="0"
              />
              <span className="text-gray-600 font-bold text-sm">SHARES</span>
            </div>
          </div>

          <div
            className={`flex justify-between items-center p-4 rounded-xl border transition-colors ${
              canAfford ? 'bg-gray-800/50 border-gray-700' : 'bg-red-900/10 border-red-900/50'
            }`}
          >
            <span className="text-gray-400 text-sm">Estimated Cost</span>
            <span className="text-white font-mono text-2xl font-bold">
              ${totalCost.toLocaleString(undefined, { minimumFractionDigits: 2 })}
            </span>
          </div>
        </div>
      </div>

      <div className="mt-6 space-y-4">
        {message && (
          <div
            className={`text-center text-sm font-bold p-3 rounded-xl animate-pulse border ${
              message.includes('✅')
                ? 'bg-green-900/20 text-green-400 border-green-800/50'
                : 'bg-red-900/20 text-red-400 border-red-800/50'
            }`}
          >
            {message}
          </div>
        )}

        <button
          onClick={handleBuy}
          disabled={loading || qtyNumber < 1 || !canAfford}
          className={`w-full font-bold py-4 rounded-xl text-lg transition-all duration-200 shadow-lg ${
            loading || qtyNumber < 1 || !canAfford
              ? 'bg-gray-800 text-gray-500 cursor-not-allowed border border-gray-700'
              : 'bg-blue-600 hover:bg-blue-500 text-white shadow-blue-900/20 hover:scale-[1.02] active:scale-[0.98]'
          }`}
        >
          {loading ? 'Processing...' : canAfford ? 'Confirm Buy Order' : 'Insufficient Funds'}
        </button>

        <p className="text-xs text-center text-gray-600 italic">
          Trades are executed instantly at current market price.
        </p>
      </div>
    </div>
  );
}
