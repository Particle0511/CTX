"use client";

import { useEffect, useState } from "react";
import Link from "next/link";

interface Player {
  id: string;
  name: string;
  team: string;
  position: string;
  currentPrice: number;
}

export default function LeaderboardPage() {
  const [players, setPlayers] = useState<Player[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    const fetchMarket = async () => {
      try {
        // ✅ CORRECT: Point to Backend Port 3000
        const res = await fetch("http://127.0.0.1:3000/market");
        const data = await res.json();
        
        // Sort by Price (High to Low)
        const sorted = data.sort(
          (a: Player, b: Player) => b.currentPrice - a.currentPrice
        );
        setPlayers(sorted);
        setLoading(false);
      } catch (error) {
        console.error("Error fetching leaderboard:", error);
      }
    };

    fetchMarket();
    // Live updates every 5 seconds
    const interval = setInterval(fetchMarket, 5000);
    return () => clearInterval(interval);
  }, []);

  if (loading) {
    return (
      <div className="min-h-screen bg-black text-white flex items-center justify-center font-mono">
        <div className="flex flex-col items-center gap-4">
          <div className="h-8 w-8 border-4 border-yellow-500 border-t-transparent rounded-full animate-spin"></div>
          <p className="animate-pulse tracking-widest uppercase text-xs">Calculating MVP Race...</p>
        </div>
      </div>
    );
  }

  // Podium Logic
  const top3 = players.slice(0, 3);
  const restOfField = players.slice(3);

  return (
    <div className="min-h-screen bg-black text-white p-8 font-sans">
      {/* Navbar */}
      <nav className="flex justify-between items-center mb-12 max-w-5xl mx-auto">
        <Link
          href="/"
          className="text-gray-400 hover:text-white transition flex items-center gap-2 group"
        >
          <span className="group-hover:-translate-x-1 transition-transform">←</span> Back to Market
        </Link>
        <h1 className="text-2xl font-bold bg-clip-text text-transparent bg-gradient-to-r from-yellow-400 to-orange-500">
          🏆 MVP Leaderboard
        </h1>
      </nav>

      <div className="max-w-5xl mx-auto">
        {/* 🥇 THE PODIUM (Top 3) */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6 mb-12 items-end">
          
          {/* 🥈 2nd Place */}
          <div className="order-2 md:order-1 bg-gray-900/50 border border-gray-800 p-6 rounded-3xl flex flex-col items-center justify-end h-64 relative">
            <div className="text-4xl mb-2">🥈</div>
            <h3 className="text-xl font-bold text-gray-300 text-center">{top3[1]?.name}</h3>
            <p className="text-gray-500 text-sm mb-4">{top3[1]?.team}</p>
            <div className="text-2xl font-mono font-bold text-white">
              ${top3[1]?.currentPrice.toFixed(2)}
            </div>
          </div>

          {/* 👑 1st Place */}
          <div className="order-1 md:order-2 bg-gradient-to-b from-yellow-900/20 to-gray-900 border border-yellow-600/50 p-6 rounded-3xl flex flex-col items-center justify-center h-80 relative shadow-2xl shadow-yellow-900/20 z-10 transform md:-translate-y-4">
            <div className="text-6xl mb-4">👑</div>
            <h3 className="text-2xl font-bold text-white text-center">
              {top3[0]?.name}
            </h3>
            <p className="text-yellow-500 font-bold mb-6">{top3[0]?.team}</p>
            <div className="bg-yellow-500 text-black font-mono font-bold text-4xl px-6 py-2 rounded-xl">
              ${top3[0]?.currentPrice.toFixed(2)}
            </div>
            <div className="absolute top-4 right-4 text-[10px] font-bold text-yellow-500 border border-yellow-500 px-2 py-1 rounded uppercase tracking-wider">
              MVP Favorite
            </div>
          </div>

          {/* 🥉 3rd Place */}
          <div className="order-3 bg-gray-900/50 border border-gray-800 p-6 rounded-3xl flex flex-col items-center justify-end h-64 relative">
            <div className="text-4xl mb-2">🥉</div>
            <h3 className="text-xl font-bold text-gray-300 text-center">{top3[2]?.name}</h3>
            <p className="text-gray-500 text-sm mb-4">{top3[2]?.team}</p>
            <div className="text-2xl font-mono font-bold text-white">
              ${top3[2]?.currentPrice.toFixed(2)}
            </div>
          </div>
        </div>

        {/* 📋 THE RANKINGS TABLE */}
        <div className="bg-gray-900 border border-gray-800 rounded-3xl overflow-hidden">
          <table className="w-full text-left">
            <thead className="bg-gray-800 text-gray-400 text-xs uppercase tracking-wider">
              <tr>
                <th className="p-4 pl-6">Rank</th>
                <th className="p-4">Player</th>
                <th className="p-4">Team</th>
                <th className="p-4 text-right pr-6">Price</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-gray-800">
              {restOfField.map((player, index) => (
                <tr
                  key={player.id}
                  className="hover:bg-gray-800/50 transition group"
                >
                  <td className="p-4 pl-6 font-mono text-gray-500">
                    #{index + 4}
                  </td>
                  <td className="p-4 font-bold text-white group-hover:text-blue-400 transition">
                    <Link href={`/asset/${player.id}`} className="block w-full">
                        {player.name}
                    </Link>
                  </td>
                  <td className="p-4 text-sm text-gray-500">{player.team}</td>
                  <td className="p-4 text-right pr-6 font-mono font-bold text-gray-300">
                    ${player.currentPrice.toFixed(2)}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}