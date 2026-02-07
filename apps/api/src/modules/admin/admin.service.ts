/* eslint-disable @typescript-eslint/require-await */
/* eslint-disable @typescript-eslint/no-unsafe-member-access */
/* eslint-disable @typescript-eslint/no-unsafe-assignment */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { Injectable } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

@Injectable()
export class AdminService {
  constructor(private prisma: PrismaService) {}

  // 📉 CRASH MARKET: Drop all prices by percentage (e.g., 20%)
  async crashMarket(percentage: number = 20) {
    const factor = 1 - percentage / 100;

    // Efficient Raw SQL to update all rows instantly
    await this.prisma
      .$executeRaw`UPDATE "Player" SET "currentPrice" = "currentPrice" * ${factor}`;

    return {
      message: `📉 MARKET CRASHED! All assets dropped by ${percentage}%.`,
    };
  }

  // 📈 PUMP MARKET: Raise all prices by percentage
  async pumpMarket(percentage: number = 20) {
    const factor = 1 + percentage / 100;

    await this.prisma
      .$executeRaw`UPDATE "Player" SET "currentPrice" = "currentPrice" * ${factor}`;

    return {
      message: `🚀 MARKET PUMPED! All assets rose by ${percentage}%.`,
    };
  }

  // 🔄 RESET MARKET: Set all prices back to $100 (Normalization)
  async resetMarket() {
    await this.prisma.$executeRaw`UPDATE "Player" SET "currentPrice" = 100`;
    return { message: '♻️ Market Reset. All assets are now $100.' };
  }

  // 🚫 BAN USER
  async banUser(userId: string) {
    // Logic to ban user (if you added an isActive field to User)
    // For now, we can just scramble their password or delete them
    return { message: `User ${userId} has been banned (Simulated).` };
  }
}
