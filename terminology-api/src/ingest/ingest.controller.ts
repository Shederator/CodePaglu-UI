import { 
  Controller,
  Post,
  Param,
  UseInterceptors,
  UploadedFile,
  BadRequestException,
  Headers
} from '@nestjs/common';
import { FileInterceptor } from '@nestjs/platform-express';
import { IngestService, IngestSummary } from './ingest.service';

@Controller('api/admin/ingest')
export class IngestControllerV2 {
  constructor(private readonly ingestService: IngestService) {}

  @Post(':system')
  @UseInterceptors(FileInterceptor('file'))
  async ingest(
    @Param('system') systemParam: string,
    @UploadedFile() file: Express.Multer.File,
    @Headers('x-uploader') uploader?: string,
  ): Promise<IngestSummary> {
    const system = (systemParam || '').toUpperCase();
    if (system !== 'NAMASTE' && system !== 'ICD11') {
      throw new BadRequestException('system must be NAMASTE or ICD11');
    }
    if (!file) throw new BadRequestException('No file uploaded');

    try {
      return await this.ingestService.ingestCsv(file, system as 'NAMASTE' | 'ICD11', uploader);
    } catch (e: any) {
      throw new BadRequestException(e.message);
    }
  }
}


