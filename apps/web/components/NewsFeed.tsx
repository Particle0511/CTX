'use client';

import { useEffect, useState } from 'react';

// ✅ Define Interface Locally
interface NewsItem {
  id: string;
  content: string;
  impact: number;
  createdAt: string;
}

export function NewsFeed() {
  const [news, setNews] = useState<NewsItem[]>([]);

  useEffect(() => {
    const fetchNews = async () => {
      try {
        // ✅ CORRECT: Point to Backend Port 3000
        const res = await fetch('http://127.0.0.1:3000/market/news');
        const data = await res.json();
        setNews(data.slice(0, 5)); // Show top 5 recent news
      } catch (err) {
        console.error('Failed to fetch news intel:', err);
      }
    };

    fetchNews();
    // Refresh news every 30 seconds
    const interval = setInterval(fetchNews, 30000);
    return () => clearInterval(interval);
  }, []);

  if (news.length === 0) return null;

  return (
    <div className="bg-gray-900/50 border border-gray-800 rounded-3xl p-6 mb-12 relative overflow-hidden">
      {/* Decorative pulse */}
      <div className="absolute top-0 left-0 w-1 h-full bg-blue-500"></div>
      
      <h3 className="text-xs font-bold text-blue-400 uppercase tracking-widest mb-4 flex items-center gap-2">
        <span className="h-2 w-2 bg-blue-500 rounded-full animate-pulse"></span>
        Market Intelligence (Live)
      </h3>
      
      <div className="space-y-3">
        {news.map((item) => (
          <div key={item.id} className="flex justify-between items-center text-sm border-b border-gray-800/50 pb-2 last:border-0 last:pb-0">
            <span className="text-gray-300 truncate max-w-2xl">📰 {item.content}</span>
            <span className={`font-bold text-xs px-2 py-1 rounded ${item.impact > 1 ? 'bg-green-900/30 text-green-400' : 'bg-red-900/30 text-red-400'}`}>
              {item.impact > 1 ? '▲ BULLISH' : '▼ BEARISH'}
            </span>
          </div>
        ))}
      </div>
    </div>
  );
}