import { Controller, Get, Query } from '@nestjs/common';
import { SpeciesService } from './species.service';

@Controller('trees')
export class SpeciesController {
  constructor(private readonly speciesService: SpeciesService) {}

  @Get('species')
  async search(@Query('query') query: string) {
    const results = await this.speciesService.search(query || '');
    return { success: true, data: results };
  }
}
