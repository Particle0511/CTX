import { Module } from '@nestjs/common';
import { PlayersService } from './players.service';
import { PlayersController } from './players.controller';
import { PrismaModule } from '../prisma/prisma.module'; // ✅ Import this

@Module({
  imports: [PrismaModule], // ✅ Add to imports
  controllers: [PlayersController],
  providers: [PlayersService],
})
export class PlayersModule {}
