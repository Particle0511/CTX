/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
/* eslint-disable */
import { Injectable, BadRequestException, OnModuleInit } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { TradeService } from './trade.service'; 

@Injectable()
export class MarketService implements OnModuleInit {
  constructor(
    private readonly prisma: PrismaService,
    private readonly tradeService: TradeService 
  ) {}

  // 1. Initialize Market Simulation
  onModuleInit() {
    this.startMarketSimulation();
  }

  // 2. The Simulation Loop
  startMarketSimulation() {
    setInterval(async () => {
      const players = await this.prisma.player.findMany();
      
      for (const player of players) {
        // A. Calculate New Price
        const volatility = 0.02; 
        const changePercent = (Math.random() * volatility * 2) - volatility;
        let newPrice = player.currentPrice * (1 + changePercent);
        
        if (newPrice < 1) newPrice = 1;

        // B. Update Database
        await this.prisma.player.update({
          where: { id: player.id },
          data: { currentPrice: newPrice }
        });

        // C. Save History Tick
        await this.prisma.priceTick.create({
          data: {
            playerId: player.id,
            price: newPrice,
            timestamp: new Date()
          }
        });

        // D. Match Limit Orders
        await this.tradeService.processPendingOrders(player.id, newPrice);
      }
    }, 5000); 
  }

  // --------------------------------------------
  // Data Fetching Methods
  // --------------------------------------------

  async getMarket() {
    return this.prisma.player.findMany({ orderBy: { currentPrice: 'desc' } });
  }

  async getLatestNews() {
    // Return news or Mock news if empty
    const news = await this.prisma.news.findMany({ orderBy: { createdAt: 'desc' }, take: 5, include: { player: { select: { name: true } } } });
    if(news.length === 0) {
        return [
            { id: '1', content: 'Market volatility increases as playoffs approach.', impact: 0, createdAt: new Date() },
            { id: '2', content: 'Analysts predict a surge in defensive player value.', impact: 0, createdAt: new Date() },
            { id: '3', content: 'Trade rumors swirl around top point guards.', impact: 0, createdAt: new Date() },
        ]
    }
    return news;
  }

  async getPriceHistory(playerId: string) {
    return this.prisma.priceTick.findMany({ where: { playerId }, orderBy: { timestamp: 'asc' }, take: 50 });
  }

  async getBalance(userId: string) {
    const user = await this.prisma.user.findUnique({ where: { id: userId }, select: { balance: true } });
    if (!user) throw new BadRequestException('User not found');
    return { balance: user.balance };
  }

  async getPlayer(id: string) {
    const player = await this.prisma.player.findUnique({ where: { id } });
    if (!player) throw new BadRequestException('Player not found');
    return player;
  }

  async getPortfolio(userId: string) {
    const items = await this.prisma.portfolio.findMany({ where: { userId }, include: { player: true } });
    return items.filter((item) => item.quantity > 0).map((item) => {
        const currentVal = item.quantity * item.player.currentPrice;
        const totalCost = item.quantity * item.avgPrice;
        return {
          ...item,
          currentValue: currentVal,
          gainLoss: currentVal - totalCost,
          percentChange: item.avgPrice > 0 ? ((item.player.currentPrice - item.avgPrice) / item.avgPrice) * 100 : 0,
        };
      });
  }

  // LEADERBOARDS
  async getLeaderboard() {
    const users = await this.prisma.user.findMany({ include: { portfolio: { include: { player: true } } } });
    const leaderboard = users.map((user) => {
      const portfolioValue = user.portfolio.reduce((sum, item) => sum + (item.quantity * item.player.currentPrice), 0);
      return {
        id: user.id,
        name: user.name || 'Anonymous Trader',
        balance: user.balance,
        portfolioValue: portfolioValue,
        netWorth: user.balance + portfolioValue
      };
    });
    return leaderboard.sort((a, b) => b.netWorth - a.netWorth).slice(0, 10);
  }

  async getAssetLeaderboard() {
    return this.prisma.player.findMany({ orderBy: { currentPrice: 'desc' }, take: 10 });
  }

  // WATCHLIST
  async toggleWatchlist(userId: string, playerId: string) {
    const existing = await this.prisma.watchlist.findUnique({ where: { userId_playerId: { userId, playerId } } });
    if (existing) {
      await this.prisma.watchlist.delete({ where: { id: existing.id } });
      return { status: 'removed' };
    } else {
      await this.prisma.watchlist.create({ data: { userId, playerId } });
      return { status: 'added' };
    }
  }

  async getWatchlist(userId: string) {
    const items = await this.prisma.watchlist.findMany({ where: { userId }, select: { playerId: true } });
    return items.map(item => item.playerId);
  }

  // ✅ FUNDS MANAGEMENT
  
  // 1. Deposit (Only used for Bankruptcy Reset now)
  async depositFunds(userId: string, amount: number) {
    if (amount <= 0) throw new BadRequestException('Amount must be positive');
    
    // Check for Bankruptcy Reset condition (Optional, but good for realism)
    if (amount === 10000) {
        const user = await this.prisma.user.findUnique({ where: { id: userId } });
        if (user.balance > 100) throw new BadRequestException('You are not bankrupt yet!');
    }

    return this.prisma.user.update({
      where: { id: userId },
      data: { balance: { increment: amount } },
      select: { balance: true }
    });
  }

  // 2. Withdraw
  async withdrawFunds(userId: string, amount: number) {
    if (amount <= 0) throw new BadRequestException('Amount must be positive');
    
    const user = await this.prisma.user.findUnique({ where: { id: userId } });
    if (user.balance < amount) throw new BadRequestException('Insufficient funds');

    return this.prisma.user.update({
      where: { id: userId },
      data: { balance: { decrement: amount } },
      select: { balance: true }
    });
  }
}