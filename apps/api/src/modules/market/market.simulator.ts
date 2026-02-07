/* eslint-disable @typescript-eslint/ban-ts-comment */
// @ts-nocheck
/* eslint-disable */
import { Injectable, Logger } from '@nestjs/common';
import { Cron } from '@nestjs/schedule';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class MarketSimulator {
  private readonly logger = new Logger(MarketSimulator.name);

  constructor(private readonly prisma: PrismaService) {}

  @Cron('*/5 * * * * *')
  async updateMarketPrices() {
    this.logger.debug('📈 Ticking Market Prices + History...');

    const players = await this.prisma.player.findMany();

    // Use transaction for data integrity
    await this.prisma.$transaction(async (tx) => {
      for (const player of players) {
        const newPrice = this.calculateNewPrice(player.currentPrice);

        // 1. Update Current Price
        await tx.player.update({
          where: { id: player.id },
          data: { currentPrice: newPrice },
        });

        // 2. ✅ SAVE HISTORY (For future Charts)
        await tx.priceTick.create({
          data: {
            playerId: player.id,
            price: newPrice,
          },
        });
      }
    });
  }

  private calculateNewPrice(currentPrice: number): number {
    const volatility = currentPrice < 50 ? 0.02 : 0.005;
    const randomMove = (Math.random() - 0.5) * 2;
    const percentChange = 1 + randomMove * volatility;
    let newPrice = currentPrice * percentChange;
    if (newPrice < 1) newPrice = 1.0;
    return Number(newPrice.toFixed(2));
  }
}
