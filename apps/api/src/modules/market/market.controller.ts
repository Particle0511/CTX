// apps/api/src/market/marketController.ts

import {
  Body,
  Controller,
  Get,
  HttpException,
  HttpStatus,
  Param,
  Post,
  Req,
  UseGuards,
} from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { MarketService } from './market.service';
import { TradeService } from './trade.service';

@Controller('market')
export class MarketController {
  constructor(
    private readonly marketService: MarketService,
    private readonly tradeService: TradeService,
    private readonly prisma: PrismaService,
  ) {}

  @Get()
  getMarket() {
    return this.marketService.getMarket();
  }

  @Get('news')
  getNews() {
    return this.marketService.getLatestNews();
  }

  @Get('leaderboard')
  getLeaderboard() {
    return this.marketService.getLeaderboard();
  }

  @Get('leaderboard/assets')
  getAssetLeaderboard() {
    return this.marketService.getAssetLeaderboard();
  }

  @Get('balance/:userId')
  getBalance(@Param('userId') userId: string) {
    return this.marketService.getBalance(userId);
  }

  @Get('portfolio/:userId')
  getPortfolio(@Param('userId') userId: string) {
    return this.marketService.getPortfolio(userId);
  }

  @Get('history/:id')
  getHistory(@Param('id') id: string) {
    return this.marketService.getPriceHistory(id);
  }

  @Get(':id')
  getPlayer(@Param('id') id: string) {
    return this.marketService.getPlayer(id);
  }

  @UseGuards(JwtAuthGuard)
  @Post('deposit')
  async depositFunds(
    @Req() req: { user: { userId: string } },
    @Body() body: { amount: number },
  ) {
    return this.marketService.depositFunds(
      req.user.userId,
      Number(body.amount || 0),
    );
  }

  @UseGuards(JwtAuthGuard)
  @Post('withdraw')
  async withdrawFunds(
    @Req() req: { user: { userId: string } },
    @Body() body: { amount: number },
  ) {
    return this.marketService.withdrawFunds(
      req.user.userId,
      Number(body.amount || 0),
    );
  }

  @Get('watchlist/:userId')
  getWatchlist(@Param('userId') userId: string) {
    return this.marketService.getWatchlist(userId);
  }

  @UseGuards(JwtAuthGuard)
  @Post('watchlist')
  async toggleWatchlist(
    @Req() req: { user: { userId: string } },
    @Body() body: { playerId: string },
  ) {
    return this.marketService.toggleWatchlist(req.user.userId, body.playerId);
  }

  @Get('orders/:userId')
  async getOrderHistory(@Param('userId') userId: string) {
    try {
      return await this.prisma.trade.findMany({
        where: { userId },
        orderBy: { timestamp: 'desc' },
        include: {
          player: {
            select: { name: true, team: true, position: true },
          },
        },
      });
    } catch {
      throw new HttpException(
        'Failed to fetch orders',
        HttpStatus.INTERNAL_SERVER_ERROR,
      );
    }
  }

  @Get('orders/pending/:userId')
  async getPendingOrders(@Param('userId') userId: string) {
    return this.prisma.order.findMany({
      where: { userId, status: 'PENDING' },
      include: { player: true },
      orderBy: { createdAt: 'desc' },
    });
  }

  @UseGuards(JwtAuthGuard)
  @Post('order')
  async placeOrder(
    @Req() req: { user: { userId: string } },
    @Body()
    body: {
      playerId: string;
      type: 'BUY' | 'SELL';
      quantity: number;
      targetPrice: number;
    },
  ) {
    const playerId = String(body.playerId || '').trim();
    const type = body.type;
    const quantity = Number(body.quantity);
    const targetPrice = Number(body.targetPrice);

    if (!playerId) {
      throw new HttpException('playerId is required', HttpStatus.BAD_REQUEST);
    }

    if (type !== 'BUY' && type !== 'SELL') {
      // eslint-disable-next-line prettier/prettier
      throw new HttpException('type must be BUY or SELL', HttpStatus.BAD_REQUEST);
    }

    if (!Number.isFinite(quantity) || quantity <= 0) {
      throw new HttpException(
        'quantity must be a positive number',
        HttpStatus.BAD_REQUEST,
      );
    }

    if (!Number.isFinite(targetPrice) || targetPrice <= 0) {
      throw new HttpException(
        'targetPrice must be a positive number',
        HttpStatus.BAD_REQUEST,
      );
    }

    const result: unknown = await this.tradeService.placeLimitOrder(
      req.user.userId,
      playerId,
      type,
      quantity,
      targetPrice,
    );

    return result;
  }

  // ✅ NEW: CANCEL LIMIT ORDER (ONLY PENDING)
  @UseGuards(JwtAuthGuard)
  @Post('order/cancel/:orderId')
  async cancelOrder(
    @Req() req: { user: { userId: string } },
    @Param('orderId') orderId: string,
  ) {
    if (!orderId) {
      throw new HttpException('orderId is required', HttpStatus.BAD_REQUEST);
    }

    const result: unknown = await this.tradeService.cancelLimitOrder(
      req.user.userId,
      String(orderId),
    );

    return result;
  }

  @UseGuards(JwtAuthGuard)
  @Post('buy')
  async buyPlayer(
    @Req() req: { user: { userId: string } },
    @Body() body: { playerId: string; quantity: number },
  ) {
    const playerId = String(body.playerId || '').trim();
    const quantity = Number(body.quantity);

    if (!playerId) {
      throw new HttpException('playerId is required', HttpStatus.BAD_REQUEST);
    }

    if (!Number.isFinite(quantity) || quantity <= 0) {
      throw new HttpException(
        'quantity must be a positive number',
        HttpStatus.BAD_REQUEST,
      );
    }

    const result: unknown = await this.tradeService.buyAsset(
      req.user.userId,
      playerId,
      quantity,
    );

    return result;
  }

  @UseGuards(JwtAuthGuard)
  @Post('sell')
  async sellAsset(
    @Req() req: { user: { userId: string } },
    @Body() body: { playerId: string; quantity: number },
  ) {
    const playerId = String(body.playerId || '').trim();
    const quantity = Number(body.quantity);

    if (!playerId) {
      throw new HttpException('playerId is required', HttpStatus.BAD_REQUEST);
    }

    if (!Number.isFinite(quantity) || quantity <= 0) {
      throw new HttpException(
        'quantity must be a positive number',
        HttpStatus.BAD_REQUEST,
      );
    }

    const result: unknown = await this.tradeService.sellAsset(
      req.user.userId,
      playerId,
      quantity,
    );

    return result;
  }
}
