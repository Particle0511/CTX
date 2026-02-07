"use client";

import Link from "next/link"; // <--- 1. Make sure this import is here
import { LineChart, Line, ResponsiveContainer } from "recharts";
import { TrendingUp, TrendingDown } from "lucide-react";

// eslint-disable-next-line @typescript-eslint/no-explicit-any
export function AssetCard({ asset }: { asset: any }) {
  const seed = asset.name.length;
  const data = [
    { value: asset.currentPrice * 0.9 },
    { value: asset.currentPrice * (0.95 + (seed % 3) * 0.01) },
    { value: asset.currentPrice * (1.02 - (seed % 2) * 0.01) },
    { value: asset.currentPrice * 0.98 },
    { value: asset.currentPrice },
  ];

  const isUp = data[4].value >= data[0].value;

  return (
    // 2. This <Link> tag is what makes it clickable
    <Link href={`/asset/${asset.id}`} className="block h-full">
      <div className="bg-gray-900 border border-gray-800 p-5 rounded-xl hover:border-blue-500/50 hover:bg-gray-800/80 transition cursor-pointer group h-full">
        <div className="flex justify-between items-start mb-4">
          <div>
            <h3 className="font-bold text-lg text-white group-hover:text-blue-400 transition">
              {asset.name}
            </h3>
            <span className="text-xs font-mono text-gray-400 bg-gray-800 px-2 py-1 rounded">
              {asset.team}
            </span>
          </div>
          <div className="text-right">
            <div className="text-xl font-mono font-bold text-white">
              ${asset.currentPrice.toFixed(2)}
            </div>
            <div
              className={`flex items-center text-xs justify-end ${isUp ? "text-green-400" : "text-red-400"}`}
            >
              {isUp ? (
                <TrendingUp size={12} className="mr-1" />
              ) : (
                <TrendingDown size={12} className="mr-1" />
              )}
              2.4%
            </div>
          </div>
        </div>

        {/* Mini Chart */}
        <div className="h-16 w-full opacity-50 group-hover:opacity-100 transition">
          <ResponsiveContainer width="100%" height="100%">
            <LineChart data={data}>
              <Line
                type="monotone"
                dataKey="value"
                stroke={isUp ? "#4ade80" : "#f87171"}
                strokeWidth={2}
                dot={false}
              />
            </LineChart>
          </ResponsiveContainer>
        </div>
      </div>
    </Link>
  );
}
