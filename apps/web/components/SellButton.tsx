"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function SellButton({
  playerId,
}: {
  playerId: string;
}) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleSell() {
    if (!confirm("Are you sure you want to sell 1 Share?")) return;

    setLoading(true);
    try {
      const rawToken = localStorage.getItem("token");
      const token = rawToken ? rawToken.replace(/['"]+/g, '') : null;

      if (!token) {
        router.push("/login");
        return;
      }

      const res = await fetch("http://localhost:3001/trade/sell", {
        method: "POST",
        headers: { 
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          assetId: playerId,
          quantity: 1, 
          side: "SELL",
          type: "MARKET"
        }),
      });

      if (!res.ok) {
        const data = await res.json();
        throw new Error(data.message || "Sell failed");
      }

      alert("✅ Sold!");
      router.refresh(); 
    } catch (err: unknown) {
      // ✅ FIX: Type checking
      const errorMessage = err instanceof Error ? err.message : "Sell failed";
      alert(`❌ Failed: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={handleSell}
      disabled={loading}
      className="bg-red-900/40 hover:bg-red-600 text-red-200 hover:text-white border border-red-800 px-4 py-2 rounded-lg text-sm font-bold transition"
    >
      {loading ? "Selling..." : "Sell 1 Share"}
    </button>
  );
}