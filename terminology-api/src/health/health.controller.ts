import { Controller, Get } from '@nestjs/common';
import { Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';
import { testConnection as testEsConnection } from '../search/es.client';

@Controller('health')
export class HealthController {
  private readonly logger = new Logger(HealthController.name);

  constructor(private readonly prisma: PrismaService) {}

  @Get()
  async getHealth() {
    this.logger.log('Health check requested');
    
    // Test database connection
    let dbStatus = 'OK';
    try {
      await this.prisma['concept'].count();
    } catch (error) {
      dbStatus = 'ERROR';
      this.logger.error('Database connection failed:', error);
    }

    // Test Elasticsearch connection
    let esStatus = 'OK';
    try {
      const esConnected = await testEsConnection();
      esStatus = esConnected ? 'OK' : 'ERROR';
    } catch (error) {
      esStatus = 'ERROR';
      this.logger.error('Elasticsearch connection failed:', error);
    }
    
    return {
      status: 'OK',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env['NODE_ENV'] || 'development',
      database: dbStatus,
      elasticsearch: esStatus,
    };
  }
}
