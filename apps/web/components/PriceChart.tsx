"use client";

import { useEffect, useState } from "react";
import { AreaChart, Area, YAxis, ResponsiveContainer, Tooltip } from "recharts";

interface PriceTick {
  price: number;
  timestamp: string;
}

export function PriceChart({ playerId }: { playerId: string }) {
  const [data, setData] = useState<PriceTick[]>([]);

  useEffect(() => {
    const fetchData = async () => {
      try {
        const res = await fetch(
          `http://127.0.0.1:3001/market/history/${playerId}`,
        );
        const history = await res.json();
        setData(history);
      } catch (e) {
        console.error(e);
      }
    };

    fetchData();
    // Refresh chart every 5 seconds
    const interval = setInterval(fetchData, 5000);
    return () => clearInterval(interval);
  }, [playerId]);

  if (data.length === 0)
    return (
      <div className="text-gray-500 text-sm flex items-center justify-center h-full">
        Loading Chart...
      </div>
    );

  const startPrice = data[0]?.price || 0;
  const endPrice = data[data.length - 1]?.price || 0;
  const isUp = endPrice >= startPrice;
  const color = isUp ? "#4ade80" : "#f87171"; // Green or Red

  return (
    <div className="w-full h-full min-h-[250px]">
      <ResponsiveContainer width="100%" height="100%">
        <AreaChart data={data}>
          <defs>
            <linearGradient id="colorPrice" x1="0" y1="0" x2="0" y2="1">
              <stop offset="5%" stopColor={color} stopOpacity={0.3} />
              <stop offset="95%" stopColor={color} stopOpacity={0} />
            </linearGradient>
          </defs>
          <Tooltip
            contentStyle={{
              backgroundColor: "#111",
              border: "none",
              borderRadius: "8px",
            }}
            itemStyle={{ color: "#fff" }}
            // ✅ FIX: We accept 'number | undefined' and default to 0 if it's missing.
            // This satisfies Strict Mode AND ESLint.
            formatter={(value: number | undefined) => [
              `$${(value || 0).toFixed(2)}`,
              "Price",
            ]}
            labelStyle={{ display: "none" }}
          />
          <YAxis domain={["auto", "auto"]} hide />
          <Area
            type="monotone"
            dataKey="price"
            stroke={color}
            strokeWidth={3}
            fillOpacity={1}
            fill="url(#colorPrice)"
            isAnimationActive={false}
          />
        </AreaChart>
      </ResponsiveContainer>
    </div>
  );
}
