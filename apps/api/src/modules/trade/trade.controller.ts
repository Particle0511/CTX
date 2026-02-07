import { Body, Controller, Post, Req, UseGuards } from '@nestjs/common';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { TradeService } from './trade.service';

type AuthRequest = {
  user: {
    userId: string;
  };
};

@Controller('trade')
export class TradeController {
  constructor(private readonly tradeService: TradeService) {}

  // ✅ BUY
  @UseGuards(JwtAuthGuard)
  @Post('buy')
  async buy(
    @Req() req: AuthRequest,
    @Body() body: { playerId: string; quantity: number },
  ) {
    return this.tradeService.buyAsset(
      req.user.userId,
      body.playerId,
      body.quantity,
    );
  }

  // ✅ SELL
  @UseGuards(JwtAuthGuard)
  @Post('sell')
  async sell(
    @Req() req: AuthRequest,
    @Body() body: { playerId: string; quantity: number },
  ) {
    return this.tradeService.sellAsset(
      req.user.userId,
      body.playerId,
      body.quantity,
    );
  }
}
