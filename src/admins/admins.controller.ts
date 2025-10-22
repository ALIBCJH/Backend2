import { Controller, Post, UseGuards, Req, Get, Param, ParseIntPipe, Body } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { AdminsService } from './admins.service';
import { ApplyAdminDto } from './dto/apply-admin.dto';

@Controller('admin')
export class AdminsController {
  constructor(private readonly adminsService: AdminsService) {}

  @UseGuards(JwtAuthGuard)
  @Post('apply')
  async apply(@Req() req: any, @Body() dto: ApplyAdminDto) {
    const userId = req.user?.userId;
    const app = await this.adminsService.applyForAdmin(userId);
    return { success: true, message: 'Application submitted', data: app };
  }

  @UseGuards(JwtAuthGuard)
  @Get('applications')
  async listApplications(@Req() req: any) {
    // caller must be superadmin; service will check
    const requesterId = req.user?.userId;
    const apps = await this.adminsService.listApplications(requesterId);
    return { success: true, message: 'Applications fetched', data: apps };
  }

  @UseGuards(JwtAuthGuard)
  @Post('applications/:id/approve')
  async approve(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    const reviewerId = req.user?.userId;
    const app = await this.adminsService.reviewApplication(reviewerId, id, true);
    return { success: true, message: 'Application approved', data: app };
  }

  @UseGuards(JwtAuthGuard)
  @Post('applications/:id/reject')
  async reject(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    const reviewerId = req.user?.userId;
    const app = await this.adminsService.reviewApplication(reviewerId, id, false);
    return { success: true, message: 'Application rejected', data: app };
  }
}
