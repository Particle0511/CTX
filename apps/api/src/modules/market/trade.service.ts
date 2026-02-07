/* eslint-disable prettier/prettier */
// apps/api/src/market/trade.service.ts

import { BadRequestException, Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

type OrderSide = 'BUY' | 'SELL';

@Injectable()
export class TradeService {
  constructor(private readonly prisma: PrismaService) {}

  async buyAsset(userId: string, playerId: string, quantity: number) {
    if (!userId) throw new BadRequestException('Invalid userId');
    if (!playerId) throw new BadRequestException('Invalid playerId');
    if (!Number.isFinite(quantity) || quantity <= 0) {
      throw new BadRequestException('Quantity must be > 0');
    }

    return this.prisma.$transaction(async (tx) => {
      const user = await tx.user.findUnique({ where: { id: userId } });
      const player = await tx.player.findUnique({ where: { id: playerId } });

      if (!user || !player) throw new BadRequestException('Invalid User or Player');

      const totalCost = player.currentPrice * quantity;

      if ((user.balance ?? 0) < totalCost) {
        throw new BadRequestException('Insufficient funds.');
      }

      await tx.user.update({
        where: { id: userId },
        data: { balance: { decrement: totalCost } },
      });

      const existingEntry = await tx.portfolio.findUnique({
        where: {
          userId_playerId: { userId, playerId },
        },
      });

      if (existingEntry) {
        const currentTotalValue = existingEntry.avgPrice * existingEntry.quantity;
        const newTotalValue = currentTotalValue + totalCost;
        const newQty = existingEntry.quantity + quantity;
        const newAvgPrice = newTotalValue / newQty;

        await tx.portfolio.update({
          where: { id: existingEntry.id },
          data: { quantity: newQty, avgPrice: newAvgPrice },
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
          timestamp: new Date(),
        },
      });
    });
  }

  async sellAsset(userId: string, playerId: string, quantity: number) {
    if (!userId) throw new BadRequestException('Invalid userId');
    if (!playerId) throw new BadRequestException('Invalid playerId');
    if (!Number.isFinite(quantity) || quantity <= 0) {
      throw new BadRequestException('Quantity must be > 0');
    }

    return this.prisma.$transaction(async (tx) => {
      const portfolioItem = await tx.portfolio.findUnique({
        where: {
          userId_playerId: { userId, playerId },
        },
      });

      if (!portfolioItem || portfolioItem.quantity < quantity) {
        throw new BadRequestException('Not enough shares');
      }

      const player = await tx.player.findUnique({ where: { id: playerId } });
      if (!player) throw new BadRequestException('Player not found');

      const totalValue = player.currentPrice * quantity;

      await tx.user.update({
        where: { id: userId },
        data: { balance: { increment: totalValue } },
      });

      if (portfolioItem.quantity === quantity) {
        await tx.portfolio.delete({ where: { id: portfolioItem.id } });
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
          timestamp: new Date(),
        },
      });
    });
  }

  async placeLimitOrder(
    userId: string,
    playerId: string,
    type: OrderSide,
    quantity: number,
    targetPrice: number,
  ) {
    if (!userId) throw new BadRequestException('Invalid userId');
    if (!playerId) throw new BadRequestException('Invalid playerId');

    if (type !== 'BUY' && type !== 'SELL') {
      throw new BadRequestException('type must be BUY or SELL');
    }

    if (!Number.isFinite(quantity) || quantity <= 0) {
      throw new BadRequestException('Quantity must be > 0');
    }

    if (!Number.isFinite(targetPrice) || targetPrice <= 0) {
      throw new BadRequestException('Target price must be > 0');
    }

    // ✅ optional check (not locking funds)
    if (type === 'BUY') {
      const user = await this.prisma.user.findUnique({ where: { id: userId } });
      if (!user) throw new BadRequestException('User not found');

      const approxCost = targetPrice * quantity;
      if ((user.balance ?? 0) < approxCost) {
        throw new BadRequestException(
          `Not enough balance for this limit BUY. Need ~$${approxCost.toFixed(2)}`,
        );
      }
    }

    return this.prisma.order.create({
      data: {
        userId,
        playerId,
        type,
        quantity,
        targetPrice,
        status: 'PENDING',
      },
    });
  }

  // ✅ NEW: CANCEL LIMIT ORDER (ONLY PENDING)
  async cancelLimitOrder(userId: string, orderId: string) {
    if (!userId) throw new BadRequestException('Invalid userId');
    if (!orderId) throw new BadRequestException('Invalid orderId');

    const order = await this.prisma.order.findUnique({
      where: { id: orderId },
    });

    if (!order) throw new BadRequestException('Order not found');
    if (order.userId !== userId) throw new BadRequestException('Not allowed');
    if (order.status !== 'PENDING') {
      throw new BadRequestException('Only PENDING orders can be cancelled');
    }

    const updated = await this.prisma.order.update({
      where: { id: orderId },
      data: { status: 'CANCELLED' },
    });

    return {
      success: true,
      message: 'Order cancelled',
      order: updated,
    };
  }

  async processPendingOrders(playerId: string, currentPrice: number) {
    if (!playerId) return;
    if (!Number.isFinite(currentPrice) || currentPrice <= 0) return;

    const pendingOrders = await this.prisma.order.findMany({
      where: { playerId, status: 'PENDING' },
      orderBy: { createdAt: 'asc' },
    });

    for (const order of pendingOrders) {
      try {
        const type = order.type as OrderSide;

        // eslint-disable-next-line prettier/prettier
        const shouldExecuteBuy = type === 'BUY' && currentPrice <= order.targetPrice;
        const shouldExecuteSell = type === 'SELL' && currentPrice >= order.targetPrice;

        if (!shouldExecuteBuy && !shouldExecuteSell) continue;

        if (type === 'BUY') {
          await this.buyAsset(order.userId, order.playerId, order.quantity);
        } else {
          await this.sellAsset(order.userId, order.playerId, order.quantity);
        }

        await this.prisma.order.update({
          where: { id: order.id },
          data: { status: 'FILLED' },
        });
      } catch {
        // keep pending if fails
      }
    }
  }
}
