import { Controller, Post, Body, UseGuards } from '@nestjs/common';
import { AdminService } from './admin.service';
import { JwtAuthGuard } from '../../auth/jwt-auth.guard';
import { AdminGuard } from '../../common/guards/roles.guard';

@UseGuards(JwtAuthGuard, AdminGuard)
@Controller('admin')
export class AdminController {
  constructor(private readonly adminService: AdminService) {}

  @Post('crash')
  crash(@Body() body: { percentage: number }) {
    return this.adminService.crashMarket(body.percentage || 20);
  }

  @Post('pump')
  pump(@Body() body: { percentage: number }) {
    return this.adminService.pumpMarket(body.percentage || 20);
  }

  @Post('reset')
  reset() {
    return this.adminService.resetMarket();
  }
}
