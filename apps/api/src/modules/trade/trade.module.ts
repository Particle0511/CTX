import { Module } from '@nestjs/common';
import { TradeService } from './trade.service';
import { TradeController } from './trade.controller';
import { PrismaModule } from '../prisma/prisma.module';
import { AuthModule } from '../../auth/auth.module'; // ✅ IMPORTED

@Module({
  imports: [PrismaModule, AuthModule], // ✅ REGISTERED
  controllers: [TradeController],
  providers: [TradeService],
})
export class TradeModule {}
