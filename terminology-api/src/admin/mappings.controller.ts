import { Controller, Get, Query, BadRequestException, Post, Body } from '@nestjs/common';
import { MappingsService } from './mappings.service';

@Controller('api/admin/mappings')
export class MappingsController {
  constructor(private readonly mappingsService: MappingsService) {}

  @Get('candidates')
  async getCandidates(
    @Query('status') status?: string,
    @Query('minScore') minScoreStr?: string,
    @Query('limit') limitStr?: string,
    @Query('offset') offsetStr?: string,
    @Query('sourceSystem') sourceSystem?: string,
  ) {
    let minScore: number | undefined;
    if (minScoreStr) {
      const n = Number(minScoreStr);
      if (isNaN(n) || n < 0 || n > 1) throw new BadRequestException('minScore must be between 0 and 1');
      minScore = n;
    }

    let limit: number | undefined;
    if (limitStr) {
      const n = Number(limitStr);
      if (isNaN(n) || n < 1 || n > 100) throw new BadRequestException('limit must be between 1 and 100');
      limit = n;
    }

    let offset: number | undefined;
    if (offsetStr) {
      const n = Number(offsetStr);
      if (isNaN(n) || n < 0) throw new BadRequestException('offset must be >= 0');
      offset = n;
    }

    return this.mappingsService.listCandidates({ status, minScore, limit, offset, sourceSystem });
  }

  @Post('approve')
  async approve(
    @Body('candidateId') candidateId: string,
    @Body('equivalence') equivalence: string,
    @Body('reviewer') reviewer: string,
  ) {
    if (!candidateId || !equivalence || !reviewer) throw new BadRequestException('candidateId, equivalence, reviewer are required');
    return this.mappingsService.approveCandidate(candidateId, equivalence, reviewer);
  }

  @Post('reject')
  async reject(
    @Body('candidateId') candidateId: string,
    @Body('reviewer') reviewer: string,
    @Body('reason') reason?: string,
  ) {
    if (!candidateId || !reviewer) throw new BadRequestException('candidateId and reviewer are required');
    return this.mappingsService.rejectCandidate(candidateId, reviewer, reason);
  }
}


