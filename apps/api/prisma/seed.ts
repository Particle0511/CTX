// eslint-disable-next-line @typescript-eslint/ban-ts-comment
// @ts-nocheck
/* eslint-disable */
import { PrismaClient } from '@prisma/client';
import * as bcrypt from 'bcrypt';

const prisma = new PrismaClient();

// ------------------------------------------------------
// 🏀 MARKET DATA
// ------------------------------------------------------
const players = [
  // 🏆 TIER 1: MVP GODS
  { name: 'Nikola Jokic', team: 'DEN', position: 'C', price: 98.5 },
  { name: 'Luka Doncic', team: 'DAL', position: 'PG', price: 97.2 },
  { name: 'Giannis A', team: 'MIL', position: 'PF', price: 96.0 },
  { name: 'Shai Gilgeous-A', team: 'OKC', position: 'PG', price: 95.4 },
  { name: 'Joel Embiid', team: 'PHI', position: 'C', price: 94.8 },
  { name: 'Jayson Tatum', team: 'BOS', position: 'SF', price: 93.5 },
  { name: 'Victor W', team: 'SAS', position: 'C', price: 92.0 },
  { name: 'Anthony Edwards', team: 'MIN', position: 'SG', price: 91.2 },
  { name: 'Stephen Curry', team: 'GSW', position: 'PG', price: 90.5 },

  // ⭐ TIER 2: SUPERSTARS
  { name: 'Kevin Durant', team: 'PHX', position: 'PF', price: 88.0 },
  { name: 'Devin Booker', team: 'PHX', position: 'SG', price: 87.5 },
  { name: 'Jalen Brunson', team: 'NYK', position: 'PG', price: 86.0 },
  { name: 'Donovan Mitchell', team: 'CLE', position: 'SG', price: 85.2 },
  { name: 'LeBron James', team: 'LAL', position: 'SF', price: 84.5 },
  { name: 'Tyrese Haliburton', team: 'IND', position: 'PG', price: 83.0 },
  { name: 'Anthony Davis', team: 'LAL', position: 'C', price: 82.5 },
  { name: 'Ja Morant', team: 'MEM', position: 'PG', price: 81.0 },
  { name: "De'Aaron Fox", team: 'SAC', position: 'PG', price: 80.5 },
  { name: 'Bam Adebayo', team: 'MIA', position: 'C', price: 79.0 },
  { name: 'Kawhi Leonard', team: 'LAC', position: 'SF', price: 78.5 },
  { name: 'Domantas Sabonis', team: 'SAC', position: 'C', price: 77.0 },
  { name: 'Jaylen Brown', team: 'BOS', position: 'SG', price: 76.5 },
  { name: 'Trae Young', team: 'ATL', position: 'PG', price: 75.0 },

  // 🚀 TIER 3: RISING STARS
  { name: 'Tyrese Maxey', team: 'PHI', position: 'PG', price: 74.0 },
  { name: 'Paolo Banchero', team: 'ORL', position: 'PF', price: 72.5 },
  { name: 'Kyrie Irving', team: 'DAL', position: 'SG', price: 71.0 },
  { name: 'Zion Williamson', team: 'NOP', position: 'PF', price: 70.5 },
  { name: 'Paul George', team: 'PHI', position: 'SF', price: 69.0 },
  { name: 'Damian Lillard', team: 'MIL', position: 'PG', price: 68.5 },
  { name: 'Chet Holmgren', team: 'OKC', position: 'C', price: 67.0 },
  { name: 'Alperen Sengun', team: 'HOU', position: 'C', price: 66.5 },
  { name: 'Scottie Barnes', team: 'TOR', position: 'SF', price: 65.0 },
  { name: 'Lauri Markkanen', team: 'UTA', position: 'PF', price: 64.0 },
  { name: 'Jamal Murray', team: 'DEN', position: 'PG', price: 63.5 },
  { name: 'Pascal Siakam', team: 'IND', position: 'PF', price: 62.0 },
  { name: 'Jimmy Butler', team: 'MIA', position: 'SF', price: 61.5 },
  { name: 'Karl-Anthony Towns', team: 'MIN', position: 'PF', price: 60.0 },
  { name: 'LaMelo Ball', team: 'CHA', position: 'PG', price: 59.5 },
  { name: 'Cade Cunningham', team: 'DET', position: 'PG', price: 58.0 },
  { name: 'Jaren Jackson Jr.', team: 'MEM', position: 'PF', price: 57.5 },
  { name: 'Brandon Ingram', team: 'NOP', position: 'SF', price: 56.0 },
  { name: 'Franz Wagner', team: 'ORL', position: 'SF', price: 55.0 },

  // 💎 TIER 4: HIGH VALUE ASSETS
  { name: 'Jalen Williams', team: 'OKC', position: 'PF', price: 54.0 },
  { name: 'Darius Garland', team: 'CLE', position: 'PG', price: 52.5 },
  { name: 'Evan Mobley', team: 'CLE', position: 'C', price: 51.0 },
  { name: 'Desmond Bane', team: 'MEM', position: 'SG', price: 50.0 },
  { name: 'Mikal Bridges', team: 'NYK', position: 'SF', price: 48.5 },
  { name: 'Dejounte Murray', team: 'NOP', position: 'SG', price: 47.0 },
  { name: 'Julius Randle', team: 'MIN', position: 'PF', price: 46.0 },
  { name: 'Rudy Gobert', team: 'MIN', position: 'C', price: 45.0 },
  { name: 'Derrick White', team: 'BOS', position: 'PG', price: 42.5 },
  { name: 'Myles Turner', team: 'IND', position: 'C', price: 40.0 },
];

// ✅ same slug logic as frontend assets.ts
function toSlugFile(name: string) {
  return String(name || '')
    .toLowerCase()
    .trim()
    .replace(/['".]/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/-+/g, '-')
    .replace(/(^-|-$)/g, '');
}

// ✅ consistent symbol logic
function makeSymbol(p: { name: string }) {
  const last = p.name.split(' ').pop()?.toUpperCase() || 'UNKNOWN';

  // handle special cases / duplicates
  if (p.name === 'Jalen Williams') return 'JDUB';
  if (p.name === 'Jaylen Brown') return 'BROWN';
  if (p.name === 'Giannis A') return 'GIANNIS';
  if (p.name === 'Victor W') return 'WEMBY';
  if (p.name === 'Shai Gilgeous-A') return 'SHAI';
  if (p.name === 'Jamal Murray') return 'MURRAY';
  if (p.name === 'Dejounte Murray') return 'DEJOUNTE';

  // basic fallback
  return last;
}

async function main() {
  console.log('🌱 Starting seed...');

  // ✅ 1) Clean DB (order matters because relations)
  try {
    await prisma.trade.deleteMany();
    await prisma.order.deleteMany();
    await prisma.portfolio.deleteMany();
    await prisma.priceTick.deleteMany();
    await prisma.watchlist.deleteMany();
    await prisma.news.deleteMany();
    await prisma.player.deleteMany();
    await prisma.user.deleteMany();
  } catch (e) {
    console.log('⚠️ Database might already be clean.');
  }

  // ✅ 2) Create ONLY ONE permanent ADMIN
  const adminEmail = 'admin@ctx.com';
  const adminPasswordPlain = 'Admin@CTX2026';

  const adminPassword = await bcrypt.hash(adminPasswordPlain, 10);

  const admin = await prisma.user.create({
    data: {
      email: adminEmail,
      name: 'CTX Admin',
      password: adminPassword,
      role: 'ADMIN',
      balance: 1000000,
    },
  });

  console.log(`✅ Admin Created: ${admin.email}`);

  // ✅ 3) Create Players + Price history
  for (const p of players) {
    const symbol = makeSymbol(p);

    // ✅ set LOCAL image path (frontend will load from /public/players)
    const playerImg = `/players/${toSlugFile(p.name)}.png`;

    const player = await prisma.player.create({
      data: {
        name: p.name,
        symbol,
        team: p.team,
        position: p.position,
        currentPrice: p.price,
        image: playerImg,
      },
    });

    // ✅ Price history (48 ticks, 30 min interval)
    const historyData = [];
    let price = p.price;
    const now = new Date();

    for (let i = 48; i >= 0; i--) {
      const change = (Math.random() - 0.5) * 2; // -1% to +1%
      price = price * (1 + change / 100);
      const volume = Math.floor(Math.random() * 5000) + 500;

      historyData.push({
        playerId: player.id,
        price: parseFloat(price.toFixed(2)),
        volume,
        timestamp: new Date(now.getTime() - i * 30 * 60 * 1000),
      });
    }

    await prisma.priceTick.createMany({ data: historyData });
  }

  console.log(`✅ Seeded ${players.length} Players with Chart History.`);
  console.log('🚀 Seed completed successfully.');
  console.log(`🔑 ADMIN LOGIN -> ${adminEmail} / ${adminPasswordPlain}`);
}

main()
  .catch((e) => {
    console.error(e);
    process.exit(1);
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
