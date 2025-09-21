import { Controller, Get, Query, Logger, BadRequestException } from '@nestjs/common';
import { AuditService, AuditLogResponse } from './audit.service';

@Controller('api/audit')
export class AuditController {
  private readonly logger = new Logger(AuditController.name);

  constructor(private readonly auditService: AuditService) {}

  @Get('logs')
  async getAuditLogs(
    @Query('limit') limitStr?: string,
    @Query('offset') offsetStr?: string,
    @Query('action') action?: string
  ): Promise<AuditLogResponse> {
    // Validate and parse limit parameter
    let limit = 50; // default
    if (limitStr) {
      const parsedLimit = parseInt(limitStr, 10);
      if (isNaN(parsedLimit) || parsedLimit < 1 || parsedLimit > 100) {
        throw new BadRequestException('Limit must be a number between 1 and 100');
      }
      limit = parsedLimit;
    }

    // Validate and parse offset parameter
    let offset = 0; // default
    if (offsetStr) {
      const parsedOffset = parseInt(offsetStr, 10);
      if (isNaN(parsedOffset) || parsedOffset < 0) {
        throw new BadRequestException('Offset must be a non-negative number');
      }
      offset = parsedOffset;
    }

    try {
      const startTime = Date.now();
      
      this.logger.log(`Audit logs request: limit=${limit} offset=${offset} action=${action || 'all'}`);
      
      const result = await this.auditService.getAuditLogs(limit, offset, action);
      
      const duration = Date.now() - startTime;
      this.logger.log(
        `Audit logs completed in ${duration}ms: ${result.logs.length} logs, total=${result.total}`
      );

      return result;
    } catch (error: any) {
      this.logger.error(`Audit logs request failed: ${error.message}`, error.stack);
      throw new BadRequestException(`Failed to get audit logs: ${error.message}`);
    }
  }
}
