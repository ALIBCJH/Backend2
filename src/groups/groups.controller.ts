import { Controller, Post, Body, UseGuards, Req, Param, ParseIntPipe, Delete, Get } from '@nestjs/common';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';
import { GroupsService } from './groups.service';
import { CreateGroupDto } from './dto/create-group.dto';

@Controller('groups')
export class GroupsController {
  constructor(private readonly groupsService: GroupsService) {}

  @UseGuards(JwtAuthGuard)
  @Post()
  async createGroup(@Req() req: any, @Body() dto: CreateGroupDto) {
    const userId = req.user?.userId;
    const group = await this.groupsService.createGroup(userId, dto.name, dto.description);
    return { success: true, message: 'Group created', data: group };
  }

  @UseGuards(JwtAuthGuard)
  @Post(':id/join')
  async joinGroup(@Req() req: any, @Param('id', ParseIntPipe) id: number) {
    const userId = req.user?.userId;
    const membership = await this.groupsService.joinGroup(userId, id);
    return { success: true, message: 'Joined group', data: membership };
  }

  @UseGuards(JwtAuthGuard)
  @Delete(':id/members/:userId')
  async removeMember(@Req() req: any, @Param('id', ParseIntPipe) id: number, @Param('userId', ParseIntPipe) userId: number) {
    const requesterId = req.user?.userId;
    const result = await this.groupsService.removeUserFromGroup(requesterId, id, userId);
    return { success: true, message: 'User removed', data: result };
  }

  // Backwards-compatible POST route as requested: POST /groups/:id/remove/:userId
  @UseGuards(JwtAuthGuard)
  @Post(':id/remove/:userId')
  async removeMemberPost(@Req() req: any, @Param('id', ParseIntPipe) id: number, @Param('userId', ParseIntPipe) userId: number) {
    const requesterId = req.user?.userId;
    const result = await this.groupsService.removeUserFromGroup(requesterId, id, userId);
    return { success: true, message: 'User removed', data: result };
  }

  @UseGuards(JwtAuthGuard)
  @Get(':id/members')
  async listMembers(@Param('id', ParseIntPipe) id: number) {
    const members = await this.groupsService.listMembers(id);
    return { success: true, message: 'Members fetched', data: members };
  }

  @UseGuards(JwtAuthGuard)
  @Get('leaderboard')
  async groupLeaderboard() {
    const data = await this.groupsService.getGroupLeaderboard();
    return { success: true, message: 'Group leaderboard', data };
  }
}
