"use client";

import { useState } from "react";
import { useRouter } from "next/navigation";

export function BuyButton({
  playerId,
  price,
}: {
  playerId: string;
  price: number;
}) {
  const [loading, setLoading] = useState(false);
  const router = useRouter();

  async function handleBuy() {
    setLoading(true);
    try {
      // 1. Get Token
      const rawToken = localStorage.getItem("token");
      const token = rawToken ? rawToken.replace(/['"]+/g, '') : null;

      if (!token) {
        alert("Please log in to trade.");
        router.push("/login");
        return;
      }

      // 2. Send Request
      const res = await fetch("http://localhost:3001/trade/buy", {
        method: "POST",
        headers: { 
            "Content-Type": "application/json",
            "Authorization": `Bearer ${token}`
        },
        body: JSON.stringify({
          assetId: playerId,
          quantity: 1, 
          side: "BUY",
          type: "MARKET"
        }),
      });

      if (!res.ok) {
          const errorData = await res.json();
          throw new Error(errorData.message || "Failed to buy");
      }

      alert(`✅ Successfully bought 1 Share at $${price.toFixed(2)}!`);
      router.refresh(); 
      router.push("/portfolio"); 
    } catch (err: unknown) {
      // ✅ FIX: specific type checking instead of 'any'
      const errorMessage = err instanceof Error ? err.message : "Unknown error";
      alert(`❌ Error: ${errorMessage}`);
    } finally {
      setLoading(false);
    }
  }

  return (
    <button
      onClick={handleBuy}
      disabled={loading}
      className="w-full bg-green-600 hover:bg-green-500 text-white font-bold py-4 rounded-xl text-xl transition shadow-lg shadow-green-900/20 disabled:opacity-50 disabled:cursor-not-allowed"
    >
      {loading ? "Processing..." : `BUY 1 Share for $${price.toFixed(2)}`}
    </button>
  );
}