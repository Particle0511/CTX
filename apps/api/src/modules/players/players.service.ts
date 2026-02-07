import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class PlayersService {
  constructor(private prisma: PrismaService) {}

  // 1. Get All Players (with optional search)
  async findAll(query?: string) {
    return this.prisma.player.findMany({
      where: query
        ? {
            OR: [
              { name: { contains: query, mode: 'insensitive' } },
              { symbol: { contains: query, mode: 'insensitive' } },
            ],
          }
        : undefined,
      orderBy: { currentPrice: 'desc' }, // Show most expensive first
    });
  }

  // 2. Get Single Player + Chart History
  async findOne(id: string) {
    return this.prisma.player.findUnique({
      where: { id },
      include: {
        priceHistory: {
          orderBy: { timestamp: 'asc' }, // Oldest to newest for charts
          take: 50, // Limit data points for now
        },
      },
    });
  }
}
