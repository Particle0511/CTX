// apps/web/lib/api.ts

import { getPlayerImageSmart, getTeamLogoByCode } from '@/lib/assets';

const API_BASE_URL = process.env.NEXT_PUBLIC_API_URL || 'http://localhost:3001';

export interface Player {
  id: string;
  name: string;
  symbol: string;
  team: string;
  position?: string;
  currentPrice: number;

  /**
   * ✅ Always present after normalization
   * - backend image if provided
   * - else frontend fallback "/players/<slug>.png"
   */
  image: string;

  /**
   * ✅ optional helper
   */
  teamLogo?: string;

  // Optional frontend fields
  changePercent?: number;
  volume?: number;
  priceHistory?: { price: number; timestamp: string }[];
  chartData?: { val: number }[];
}

export interface NewsItem {
  id: string;
  content: string;
  impact: number;
  createdAt: string;
}

/**
 * ✅ Raw shape from backend (keep it flexible but typed)
 * Avoids `any` and avoids eslint error.
 */
type RawPlayer = Partial<{
  id: string | number;
  playerId: string | number;
  assetId: string | number;

  name: string;
  playerName: string;
  title: string;

  symbol: string;
  ticker: string;

  team: string;
  teamCode: string;

  position: string;

  currentPrice: number | string;
  price: number | string;

  image: string;
}>;

function normalizePlayer(raw: RawPlayer): Player | null {
  const id = String(raw.id ?? raw.playerId ?? raw.assetId ?? '');
  const name = String(raw.name ?? raw.playerName ?? raw.title ?? '');
  const symbol = String(raw.symbol ?? raw.ticker ?? '').toUpperCase();
  const team = String(raw.team ?? raw.teamCode ?? '').toUpperCase();

  // must have valid id+name
  if (!id || !name) return null;

  const currentPrice = Number(raw.currentPrice ?? raw.price ?? 0);

  // ✅ Prefer backend image else frontend fallback
  const backendImage = raw.image ? String(raw.image) : '';
  const image =
    backendImage && backendImage.length > 0
      ? backendImage
      : getPlayerImageSmart({ name, symbol });

  return {
    id,
    name,
    symbol,
    team,
    position: raw.position ? String(raw.position) : undefined,
    currentPrice,
    image,
    teamLogo: getTeamLogoByCode(team),
  };
}

// ✅ 1) GET ALL PLAYERS (Market Feed)
export async function fetchLeaderboard(): Promise<Player[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/market`, { cache: 'no-store' });

    if (!res.ok) throw new Error(`Failed to fetch market players: ${res.status}`);

    const data: unknown = await res.json();
    if (!Array.isArray(data)) return [];

    const normalized = data
      .map((p) => normalizePlayer(p as RawPlayer))
      .filter((p): p is Player => Boolean(p));

    return normalized;
  } catch (e) {
    console.error('fetchLeaderboard error:', e);
    return [];
  }
}

// ✅ 2) GET NEWS
export async function fetchNews(): Promise<NewsItem[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/market/news`, { cache: 'no-store' });
    if (!res.ok) return [];

    const data: unknown = await res.json();
    return Array.isArray(data) ? (data as NewsItem[]) : [];
  } catch (error) {
    console.error('fetchNews error:', error);
    return [];
  }
}

// ✅ 3) GET CHART HISTORY
export async function fetchChartData(playerId: string): Promise<{ price: number; timestamp: string }[]> {
  try {
    const res = await fetch(`${API_BASE_URL}/market/history/${playerId}`, { cache: 'no-store' });
    if (!res.ok) return [];

    const data: unknown = await res.json();
    return Array.isArray(data) ? (data as { price: number; timestamp: string }[]) : [];
  } catch (error) {
    console.error('fetchChartData error:', error);
    return [];
  }
}

// ✅ 4) FETCH USER PORTFOLIO
export async function fetchPortfolio(userId: string) {
  try {
    const res = await fetch(`${API_BASE_URL}/market/portfolio/${userId}`, { cache: 'no-store' });
    if (!res.ok) return [];

    const data: unknown = await res.json();
    return Array.isArray(data) ? data : [];
  } catch (error) {
    console.error('fetchPortfolio error:', error);
    return [];
  }
}

// ✅ 5) MARKET FEED (Alias)
export async function fetchMarketFeed() {
  return fetchLeaderboard();
}
