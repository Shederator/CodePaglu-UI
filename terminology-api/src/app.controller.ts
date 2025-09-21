import { Controller, Get } from '@nestjs/common';
import { Logger } from '@nestjs/common';

@Controller()
export class AppController {
  private readonly logger = new Logger(AppController.name);

  @Get()
  getHello() {
    this.logger.log('Root endpoint requested');
    
    return {
      message: 'Terminology API is running',
      version: '1.0.0',
      timestamp: new Date().toISOString(),
    };
  }
}
