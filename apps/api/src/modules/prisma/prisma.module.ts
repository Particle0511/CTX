import { Global, Module } from '@nestjs/common';
import { PrismaService } from './prisma.service';

@Global() // <--- CRITICAL: This makes it available everywhere
@Module({
  providers: [PrismaService],
  exports: [PrismaService], // <--- CRITICAL: Allow others to use it
})
export class PrismaModule {}
