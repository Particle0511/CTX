// apps/web/lib/assets.ts
// ✅ Central place for local player headshots + team logos (fast + robust)

export type TeamCode =
  | 'ATL'
  | 'BOS'
  | 'BKN'
  | 'CHA'
  | 'CHI'
  | 'CLE'
  | 'DAL'
  | 'DEN'
  | 'DET'
  | 'GSW'
  | 'HOU'
  | 'IND'
  | 'LAC'
  | 'LAL'
  | 'MEM'
  | 'MIA'
  | 'MIL'
  | 'MIN'
  | 'NOP'
  | 'NYK'
  | 'OKC'
  | 'ORL'
  | 'PHI'
  | 'PHX'
  | 'POR'
  | 'SAC'
  | 'SAS'
  | 'TOR'
  | 'UTA'
  | 'WAS'
  | string;

// ✅ Your folders (you already added these)
export const PLAYER_IMG_DIR = '/players';
export const TEAM_IMG_DIR = '/teams';

// ✅ Common placeholders
export const PLAYER_FALLBACK_IMG = '/placeholders/player-placeholder.png';
export const TEAM_FALLBACK_IMG = '/placeholders/team-placeholder.png';
export const USER_LOGO_IMG = '/placeholders/userlogo.png';

/**
 * ✅ Converts any player name into a safe filename
 * Example:
 * "Nikola Jokic" -> "nikola-jokic.png"
 * "De'Aaron Fox" -> "deaaron-fox.png"
 * "Shai Gilgeous-A" -> "shai-gilgeous-a.png"
 */
export function toSlugFile(name: string): string {
  return String(name || '')
    .toLowerCase()
    .trim()
    .replace(/['".]/g, '') // remove quotes/dots
    .replace(/[^a-z0-9]+/g, '-') // spaces + symbols -> -
    .replace(/-+/g, '-') // remove duplicate --
    .replace(/(^-|-$)/g, ''); // trim -
}

export function getPlayerImageByName(name?: string): string {
  if (!name) return PLAYER_FALLBACK_IMG;
  return `${PLAYER_IMG_DIR}/${toSlugFile(name)}.png`;
}

export function getTeamLogoByCode(team?: string): string {
  if (!team) return TEAM_FALLBACK_IMG;
  return `${TEAM_IMG_DIR}/${String(team).toUpperCase()}.png`;
}

/**
 * ✅ Optional: if your backend sends `symbol` like "JOKIC", "LUKA", etc.
 * You can map symbol → image manually if needed.
 * Otherwise we directly use name → slug.
 */
const PLAYER_SYMBOL_MAP: Record<string, string> = {
  GIANNIS: 'giannis-a.png',
  SGA: 'shai-gilgeous-a.png',
  WEMBY: 'victor-w.png',
};

export function getPlayerImageSmart(opts: { name?: string; symbol?: string }): string {
  const symbol = String(opts.symbol || '').toUpperCase().trim();
  if (symbol && PLAYER_SYMBOL_MAP[symbol]) {
    return `${PLAYER_IMG_DIR}/${PLAYER_SYMBOL_MAP[symbol]}`;
  }

  return getPlayerImageByName(opts.name);
}

/**
 * ✅ This is super useful for Portfolio / Orders pages
 * because those APIs often return ONLY assetId/playerId
 * and you need to show correct image + nice name.
 *
 * If your DB stores playerId like "nikola-jokic" then this will work.
 */
export function formatAssetLabel(assetId?: string): string {
  if (!assetId) return 'UNKNOWN';
  const v = String(assetId);

  // already looks like an id => show uppercase
  if (/^[A-Z0-9_]+$/.test(v)) return v;

  // slug -> "Nikola Jokic"
  return v
    .split('-')
    .filter(Boolean)
    .map((w) => w[0]?.toUpperCase() + w.slice(1))
    .join(' ');
}

/**
 * ✅ If your assetId is actually the playerId from backend
 * (like uuid / numeric / etc), we still need a safe link.
 */
export function getAssetLink(assetIdOrSlug: string): string {
  if (!assetIdOrSlug) return '/portfolio';
  return `/asset/${assetIdOrSlug}`;
}
