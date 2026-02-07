/* eslint-disable prettier/prettier */
import { Module } from '@nestjs/common';
import { ScheduleModule } from '@nestjs/schedule';
import { MarketModule } from './modules/market/market.module';
// ✅ FIXED PATH: 'auth' is in 'src/auth', not 'src/modules/auth'
import { AuthModule } from './auth/auth.module'; 
import { PrismaModule } from './modules/prisma/prisma.module';
import { PlayersModule } from './modules/players/players.module';
import { TradeModule } from './modules/trade/trade.module';
import { AdminModule } from './modules/admin/admin.module';

@Module({
  imports: [
    ScheduleModule.forRoot(), // ✅ Enables the Timer
    PrismaModule,
    AuthModule,
    MarketModule,
    PlayersModule,
    TradeModule,
    AdminModule,
  ],
  controllers: [],
  providers: [],
})
export class AppModule {}
