import {
  Injectable,
  UnauthorizedException,
  BadRequestException,
} from '@nestjs/common';
import { PrismaService } from '../modules/prisma/prisma.service';
import { JwtService } from '@nestjs/jwt';
import * as bcrypt from 'bcrypt';
import { User } from '@prisma/client';

@Injectable()
export class AuthService {
  constructor(
    private prisma: PrismaService,
    private jwtService: JwtService,
  ) {}

  // ✅ PERMANENT ADMIN CREDENTIALS
  private readonly ADMIN_EMAIL = 'admin@ctx.com';
  private readonly ADMIN_PASSWORD = 'Admin@12345';

  async signup(
    email: string,
    password: string,
    name: string,
  ): Promise<{ access_token: string; user: Partial<User> }> {
    const cleanEmail = String(email || '')
      .trim()
      .toLowerCase();

    const existing = await this.prisma.user.findUnique({
      where: { email: cleanEmail },
    });

    if (existing) throw new BadRequestException('Email already in use');

    const hashedPassword = await bcrypt.hash(String(password || '').trim(), 10);

    const user = await this.prisma.user.create({
      data: {
        email: cleanEmail,
        name: String(name || 'Trader').trim(),
        password: hashedPassword,
        balance: 10000,
        role: 'USER',
      },
    });

    return this.generateToken(user);
  }

  async login(
    email: string,
    password: string,
  ): Promise<{ access_token: string; user: Partial<User> }> {
    const cleanEmail = String(email || '')
      .trim()
      .toLowerCase();

    const cleanPassword = String(password || '').trim();

    // ✅ ADMIN LOGIN (AUTO CREATE + ALWAYS ADMIN)
    if (cleanEmail === this.ADMIN_EMAIL) {
      let admin = await this.prisma.user.findUnique({
        where: { email: this.ADMIN_EMAIL },
      });

      // ✅ create admin first time
      if (!admin) {
        const hashed = await bcrypt.hash(this.ADMIN_PASSWORD, 10);

        admin = await this.prisma.user.create({
          data: {
            email: this.ADMIN_EMAIL,
            name: 'CTX Admin',
            password: hashed,
            balance: 999999999,
            role: 'ADMIN',
          },
        });
      } else {
        // ✅ force admin role always
        if (admin.role !== 'ADMIN') {
          admin = await this.prisma.user.update({
            where: { id: admin.id },
            data: { role: 'ADMIN' },
          });
        }
      }

      // ✅ admin password check
      if (cleanPassword !== this.ADMIN_PASSWORD) {
        throw new UnauthorizedException('Invalid credentials');
      }

      return this.generateToken(admin);
    }

    // ✅ NORMAL USER LOGIN
    const user = await this.prisma.user.findUnique({
      where: { email: cleanEmail },
    });

    if (!user) throw new UnauthorizedException('Invalid credentials');

    const isMatch = await bcrypt.compare(cleanPassword, user.password);
    if (!isMatch) throw new UnauthorizedException('Invalid credentials');

    return this.generateToken(user);
  }

  async updateProfile(userId: string, name: string, password?: string) {
    const data: Record<string, unknown> = {
      name: String(name || 'Trader').trim(),
    };

    if (password && String(password).trim().length > 0) {
      data.password = await bcrypt.hash(String(password).trim(), 10);
    }

    const updatedUser = await this.prisma.user.update({
      where: { id: userId },
      data,
    });

    return {
      id: updatedUser.id,
      name: updatedUser.name,
      email: updatedUser.email,
      balance: updatedUser.balance,
      role: updatedUser.role,
    };
  }

  private generateToken(user: User): {
    access_token: string;
    user: Partial<User>;
  } {
    const payload = { sub: user.id, email: user.email, role: user.role };

    return {
      access_token: this.jwtService.sign(payload),
      user: {
        id: user.id,
        name: user.name,
        email: user.email,
        balance: user.balance,
        role: user.role,
      },
    };
  }
}
