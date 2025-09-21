import { Module } from '@nestjs/common';
import { AppController } from './app.controller';
import { HealthController } from './health/health.controller';
// Removed legacy IngestController
import { IngestControllerV2 } from './ingest/ingest.controller';
import { TerminologyController } from './terminology/terminology.controller';
import { AuditController } from './audit/audit.controller';
import { EncounterController } from './encounter/encounter.controller';
import { PrismaService } from './prisma/prisma.service';
import { IngestService } from './ingest/ingest.service';
import { DbService } from './db/db.service';
// Removed legacy CsvParserService
import { IndexerService } from './search/indexer.service';
import { AutocompleteService } from './search/autocomplete.service';
import { HapiService } from './fhir/hapi.service';
import { AuditService } from './audit/audit.service';
import { OIDCService } from './auth/oidc.service';
import { JWTService } from './auth/jwt.service';
import { ABHAAuthGuard as OriginalABHAAuthGuard } from './auth/auth.guard';
import { ABHAAuthGuard } from './auth/abha-auth.guard';
import { ABHAMockService } from './auth/abha-mock.service';
import { TestJWTService } from './auth/test-jwt.service';
import { MappingsService } from './admin/mappings.service';
import { MappingsController } from './admin/mappings.controller';

@Module({
  imports: [],
  controllers: [AppController, HealthController, IngestControllerV2, TerminologyController, AuditController, EncounterController, MappingsController],
  providers: [PrismaService, DbService, IngestService, IndexerService, AutocompleteService, HapiService, AuditService, OIDCService, JWTService, OriginalABHAAuthGuard, ABHAAuthGuard, ABHAMockService, TestJWTService, MappingsService],
})
export class AppModule {}
