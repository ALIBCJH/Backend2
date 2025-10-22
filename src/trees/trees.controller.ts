import { Controller, Post, Body, UseGuards, Request, Get, HttpCode, HttpStatus } from '@nestjs/common';
import { TreesService } from './trees.service';
import { CreateTreeDto } from './dto/create-tree.dto';
import { JwtAuthGuard } from '../auth/guards/jwt-auth.guard';

@Controller('trees')
export class TreesController {
	constructor(private readonly treesService: TreesService) {}

	@UseGuards(JwtAuthGuard)
	@Post('plant')
	@HttpCode(HttpStatus.CREATED)
	async plantTree(@Request() req: any, @Body() createTreeDto: CreateTreeDto) {
		const userId = parseInt(req.user.userId || req.user.userId, 10);
		const tree = await this.treesService.plantTree(userId, createTreeDto);
		return { success: true, data: tree };
	}

	@UseGuards(JwtAuthGuard)
	@Get('my-trees')
	async getMyTrees(@Request() req: any) {
		const userId = parseInt(req.user.userId || req.user.userId, 10);
		const trees = await this.treesService.getMyTrees(userId);
		return { success: true, data: trees };
	}

	@UseGuards(JwtAuthGuard)
	@Get('leaderboard')
	async getLeaderboard() {
		const board = await this.treesService.getLeaderboard();
		return { success: true, data: board };
	}
}
