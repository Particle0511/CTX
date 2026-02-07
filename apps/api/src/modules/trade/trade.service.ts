/* eslint-disable @typescript-eslint/no-unsafe-member-access, @typescript-eslint/no-unsafe-assignment, @typescript-eslint/no-explicit-any */
import {
  Injectable,
  BadRequestException,
  NotFoundException,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class TradeService {
  constructor(private prisma: PrismaService) {}

  // ✅ MARKET BUY
  async buyAsset(userId: string, playerId: string, quantity: number) {
    return this.prisma.$transaction(async (tx) => {
      const player = await tx.player.findUnique({
        where: { id: playerId },
      });
      if (!player) throw new NotFoundException('Player not found');

      const totalCost = player.currentPrice * quantity;

      const user = await tx.user.findUnique({
        where: { id: userId },
      });
      if (!user) throw new NotFoundException('User not found');

      const currentBalance = user.balance ?? 0;

      if (currentBalance < totalCost) {
        throw new BadRequestException(
          `Insufficient funds. Need $${totalCost.toFixed(
            2,
          )}, have $${currentBalance.toFixed(2)}`,
        );
      }

      await tx.user.update({
        where: { id: userId },
        data: { balance: { decrement: totalCost } },
      });

      const portfolioItem = await tx.portfolio.findUnique({
        where: {
          userId_playerId: { userId, playerId },
        },
      });

      if (portfolioItem) {
        const currentTotalValue =
          (portfolioItem.avgPrice ?? 0) * portfolioItem.quantity;

        const newTotalValue = currentTotalValue + totalCost;
        const newQuantity = portfolioItem.quantity + quantity;
        const newAvgPrice = newTotalValue / newQuantity;

        await tx.portfolio.update({
          where: { id: portfolioItem.id },
          data: {
            quantity: newQuantity,
            avgPrice: newAvgPrice,
          },
        });
      } else {
        await tx.portfolio.create({
          data: {
            userId,
            playerId,
            quantity,
            avgPrice: player.currentPrice,
          },
        });
      }

      return tx.trade.create({
        data: {
          userId,
          playerId,
          type: 'BUY',
          quantity,
          price: player.currentPrice,
          total: totalCost,
        },
      });
    });
  }

  // ✅ MARKET SELL
  async sellAsset(userId: string, playerId: string, quantity: number) {
    return this.prisma.$transaction(async (tx) => {
      const portfolioItem = await tx.portfolio.findUnique({
        where: {
          userId_playerId: { userId, playerId },
        },
      });

      if (!portfolioItem || portfolioItem.quantity < quantity) {
        throw new BadRequestException('Insufficient shares to sell');
      }

      const player = await tx.player.findUnique({
        where: { id: playerId },
      });
      if (!player) throw new NotFoundException('Player unavailable');

      const totalValue = player.currentPrice * quantity;

      await tx.user.update({
        where: { id: userId },
        data: { balance: { increment: totalValue } },
      });

      if (portfolioItem.quantity === quantity) {
        await tx.portfolio.delete({
          where: { id: portfolioItem.id },
        });
      } else {
        await tx.portfolio.update({
          where: { id: portfolioItem.id },
          data: { quantity: { decrement: quantity } },
        });
      }

      return tx.trade.create({
        data: {
          userId,
          playerId,
          type: 'SELL',
          quantity,
          price: player.currentPrice,
          total: totalValue,
        },
      });
    });
  }

  // ✅ PLACE LIMIT ORDER (PENDING)
  async placeLimitOrder(
    userId: string,
    playerId: string,
    type: 'BUY' | 'SELL',
    quantity: number,
    targetPrice: number,
  ) {
    if (!playerId) throw new BadRequestException('PlayerId missing');

    if (!Number.isFinite(quantity) || quantity <= 0) {
      throw new BadRequestException('Invalid quantity');
    }

    if (!Number.isFinite(targetPrice) || targetPrice <= 0) {
      throw new BadRequestException('Invalid target price');
    }

    const player = await this.prisma.player.findUnique({
      where: { id: playerId },
    });
    if (!player) throw new NotFoundException('Player not found');

    // ✅ SELL limit => must have shares already
    if (type === 'SELL') {
      const holding = await this.prisma.portfolio.findUnique({
        where: {
          userId_playerId: { userId, playerId },
        },
      });

      if (!holding || holding.quantity < quantity) {
        // eslint-disable-next-line prettier/prettier
        throw new BadRequestException(
          'Not enough shares for SELL limit order',
        );
      }
    }

    // ✅ BUY limit => must have enough balance for target price
    if (type === 'BUY') {
      const user = await this.prisma.user.findUnique({
        where: { id: userId },
      });
      if (!user) throw new NotFoundException('User not found');

      const needed = targetPrice * quantity;

      if ((user.balance ?? 0) < needed) {
        throw new BadRequestException(
          `Insufficient funds for BUY limit. Need $${needed.toFixed(2)}`,
        );
      }
    }

    const order = await this.prisma.order.create({
      data: {
        userId,
        playerId,
        type,
        quantity,
        targetPrice,
        status: 'PENDING',
      },
      include: { player: true },
    });

    return {
      message: 'Limit order placed successfully',
      order,
    };
  }

  // ✅ PROCESS PENDING ORDERS (called every tick)
  async processPendingOrders(playerId: string, currentPrice: number) {
    const pendingOrders = await this.prisma.order.findMany({
      where: {
        playerId,
        status: 'PENDING',
      },
      orderBy: { createdAt: 'asc' },
    });

    if (!pendingOrders.length) return;

    for (const order of pendingOrders) {
      const shouldExecuteBuy =
        order.type === 'BUY' && currentPrice <= order.targetPrice;

      const shouldExecuteSell =
        order.type === 'SELL' && currentPrice >= order.targetPrice;

      if (!shouldExecuteBuy && !shouldExecuteSell) continue;

      try {
        if (order.type === 'BUY') {
          await this.buyAsset(order.userId, order.playerId, order.quantity);
        } else {
          await this.sellAsset(order.userId, order.playerId, order.quantity);
        }

        await this.prisma.order.update({
          where: { id: order.id },
          data: {
            status: 'EXECUTED',
          },
        });
      } catch {
        await this.prisma.order.update({
          where: { id: order.id },
          data: {
            status: 'FAILED',
          },
        });
      }
    }
  }
}
