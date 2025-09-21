import { Injectable, OnModuleInit, OnModuleDestroy, Logger } from '@nestjs/common';
import { PrismaClient } from '@prisma/client';

@Injectable()
export class PrismaService extends PrismaClient implements OnModuleInit, OnModuleDestroy {
  private readonly logger = new Logger(PrismaService.name);
  private isConnected = false;

  async onModuleInit() {
    try {
      await (this as any)['$connect']();
      this.isConnected = true;
      this.logger.log('Connected to database successfully');
    } catch (error: any) {
      this.logger.warn(`Failed to connect to database: ${error.message}`);
      this.logger.warn('Application will continue with limited functionality');
      this.isConnected = false;
    }
  }

  async onModuleDestroy() {
    if (this.isConnected) {
      await (this as any)['$disconnect']();
    }
  }

  get connected(): boolean {
    return this.isConnected;
  }
}
