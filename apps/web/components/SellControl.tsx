"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

interface SellProps {
  userId: string;
  playerId: string;
  maxQty: number;
  currentPrice: number;
}

export function SellControl({
  userId,
  playerId,
  maxQty,
  currentPrice,
}: SellProps) {
  const [qty, setQty] = useState(1);
  const [loading, setLoading] = useState(false);
  const [message, setMessage] = useState("");
  const router = useRouter();

  async function handleSell() {
    if (qty <= 0 || qty > maxQty) return;
    setLoading(true);
    setMessage("");

    try {
      const res = await fetch("http://127.0.0.1:3001/market/sell", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          userId,
          playerId,
          quantity: Number(qty),
        }),
      });

      if (!res.ok) throw new Error("Failed");

      // ✅ Silent Success (No Popup)
      setMessage("✅ Sold!");
      router.refresh();

      // Reset input if we didn't sell everything
      if (qty < maxQty) setQty(1);
    } catch (error) {
      setMessage("❌ Error");
    } finally {
      setLoading(false);
      // Clear message after 2 seconds
      setTimeout(() => setMessage(""), 2000);
    }
  }

  // Calculate estimated payout
  const payout = (qty * currentPrice).toFixed(2);

  return (
    <div className="flex flex-col items-end gap-2 min-w-[140px]">
      {/* Input Row */}
      <div className="flex items-center gap-2 bg-black/40 p-1 rounded-lg border border-gray-800 focus-within:border-red-500/50 transition">
        <input
          type="number"
          min="1"
          max={maxQty}
          value={qty}
          onChange={(e) => setQty(Number(e.target.value))}
          className="bg-transparent text-white w-12 text-center text-sm font-mono focus:outline-none"
        />
        <button
          onClick={() => setQty(maxQty)}
          className="text-[10px] bg-gray-800 hover:bg-gray-700 text-gray-300 px-2 py-1 rounded uppercase font-bold transition"
        >
          Max
        </button>
      </div>

      {/* Action Button */}
      <button
        onClick={handleSell}
        disabled={loading || qty > maxQty || qty < 1}
        className={`w-full px-4 py-2 rounded-lg text-xs font-bold transition flex justify-between items-center gap-2 ${
          loading
            ? "bg-gray-800 text-gray-500 cursor-not-allowed"
            : "bg-red-900/20 hover:bg-red-600 border border-red-900/50 text-red-200 hover:text-white"
        }`}
      >
        <span>{loading ? "..." : "SELL"}</span>
        <span className="font-mono opacity-80">${payout}</span>
      </button>

      {/* Inline Feedback Message */}
      {message && (
        <span
          className={`text-xs font-bold animate-pulse ${
            message.includes("✅") ? "text-green-400" : "text-red-400"
          }`}
        >
          {message}
        </span>
      )}
    </div>
  );
}
