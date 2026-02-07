/* eslint-disable prettier/prettier */
import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';

// ✅ 1. Define Strict Interfaces
interface LocalPlayer {
  id: string;
  name: string;
  currentPrice: number;
}

interface PrismaNewsTx {
  news: {
    create: (args: {
      data: { content: string; impact: number; playerId: string };
    }) => Promise<unknown>;
  };
  player: {
    update: (args: {
      where: { id: string };
      data: { currentPrice: number };
    }) => Promise<unknown>;
  };
  priceTick: {
    create: (args: {
      data: { price: number; playerId: string };
    }) => Promise<unknown>;
  };
}

@Injectable()
export class NewsService {
  private readonly logger = new Logger(NewsService.name);

  // ✅ Scenarios for Breaking News
  private events = [
    { text: 'dropped a 50-point masterpiece!', impact: 1.15 }, // +15%
    { text: 'is out with a calf strain.', impact: 0.85 },      // -15%
    { text: 'hit a game-winning buzzer-beater!', impact: 1.08 }, // +8%
    { text: 'was ejected for arguing with refs.', impact: 0.92 }, // -8%
    { text: 'signed a massive extension.', impact: 1.05 },     // +5%
  ];

  constructor(private prisma: PrismaService) {}

  // ==========================================================
  // 1. BACKGROUND NOISE (Every 5 Seconds)
  // Keeps the market "alive" with small fluctuations.
  // ==========================================================
  @Cron('*/5 * * * * *')
  async simulateMarketVolatility() {
    // 1. Get all players (Typed strictly)
    const players = (await this.prisma.player.findMany()) as unknown as LocalPlayer[];

    if (players.length === 0) return;

    // 2. Loop through and nudge prices
    for (const player of players) {
      // Random fluctuation between -0.5% and +0.5%
      const volatility = 0.995 + Math.random() * 0.01;
      let newPrice = Number((player.currentPrice * volatility).toFixed(2));

      // Safety floor
      if (newPrice < 1) newPrice = 1;

      // 3. Update DB (Price + History Tick)
      await this.prisma.$transaction(async (tx) => {
        const db = tx as unknown as PrismaNewsTx;

        // Update Price
        await db.player.update({
          where: { id: player.id },
          data: { currentPrice: newPrice },
        });

        // ✅ CRITICAL: Create PriceTick so charts move!
        await db.priceTick.create({
          data: {
            price: newPrice,
            playerId: player.id,
          },
        });
      });
    }
  }

  // ==========================================================
  // 2. MAJOR NEWS EVENT (Every 2 Minutes)
  // Creates a big price jump and a News Headline.
  // ==========================================================
  @Cron('0 */2 * * * *')
  async generateBreakingNews() {
    const players = (await this.prisma.player.findMany()) as unknown as LocalPlayer[];
    if (players.length === 0) return;

    // 1. Pick Random Player & Event
    const player = players[Math.floor(Math.random() * players.length)];
    const event = this.events[Math.floor(Math.random() * this.events.length)];

    // 2. Calculate Big Price Move
    const newPrice = Number((player.currentPrice * event.impact).toFixed(2));

    // 3. Execute Transaction
    await this.prisma.$transaction(async (tx) => {
      const db = tx as unknown as PrismaNewsTx;

      // A. Create News
      await db.news.create({
        data: {
          content: `${player.name} ${event.text}`,
          impact: event.impact,
          playerId: player.id,
        },
      });

      // B. Update Player Price
      await db.player.update({
        where: { id: player.id },
        data: { currentPrice: newPrice },
      });

      // C. Add History Tick (So the spike shows on the chart)
      await db.priceTick.create({
        data: {
          price: newPrice,
          playerId: player.id,
        },
      });
    });

    this.logger.log(`🚨 NEWS ALERT: ${player.name} ${event.text} (Price: $${newPrice})`);
  }

  // ==========================================================
  // 3. FETCH NEWS (Safe Method)
  // ==========================================================
  async getLatestNews() {
    return this.prisma.news.findMany({
      orderBy: { createdAt: 'desc' },
      take: 10,
      include: {
        player: {
          select: { name: true, id: true },
        },
      },
    });
  }
}