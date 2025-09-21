import { Controller, Get, Post, Query, Body, Logger, BadRequestException } from '@nestjs/common';
import { AutocompleteService, AutocompleteResponse } from '../search/autocomplete.service';
import { HapiService } from '../fhir/hapi.service';
import { PrismaService } from '../prisma/prisma.service';

export interface TranslateRequest {
  sourceSystem: string;
  sourceCode: string;
  targetSystem: string;
}

export interface TranslateMapping {
  code: string;
  display?: string;
  equivalence: string;
  provenance: string;
}

export interface TranslateResponse {
  sourceSystem: string;
  sourceCode: string;
  targetSystem: string;
  mappings: TranslateMapping[];
}

@Controller('api/terminology')
export class TerminologyController {
  private readonly logger = new Logger(TerminologyController.name);

  constructor(
    private readonly autocompleteService: AutocompleteService,
    private readonly hapiService: HapiService,
    private readonly prisma: PrismaService
  ) {}

  @Get('autocomplete')
  async autocomplete(
    @Query('q') query?: string,
    @Query('limit') limitStr?: string,
    @Query('offset') offsetStr?: string
  ): Promise<AutocompleteResponse> {
    // Validate query parameter
    if (!query || query.trim().length === 0) {
      throw new BadRequestException('Query parameter "q" is required and cannot be empty');
    }

    // Validate and parse limit parameter
    let limit = 20; // default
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
      
      this.logger.log(`Autocomplete search: query="${query}" limit=${limit} offset=${offset}`);
      
      const result = await this.autocompleteService.autocomplete(query.trim(), limit, offset);
      
      const duration = Date.now() - startTime;
      this.logger.log(
        `Autocomplete completed in ${duration}ms: ${result.results.length} results, total=${result.total}`
      );

      return result;
    } catch (error: any) {
      this.logger.error(`Autocomplete search failed: ${error.message}`, error.stack);
      throw new BadRequestException(`Search failed: ${error.message}`);
    }
  }

  @Get('stats')
  async getSearchStats(): Promise<any> {
    try {
      const stats = await this.autocompleteService.getSearchPerformanceStats();
      return {
        message: 'Search performance statistics',
        timestamp: new Date().toISOString(),
        elasticsearch_stats: stats
      };
    } catch (error: any) {
      this.logger.error(`Failed to get search stats: ${error.message}`);
      throw new BadRequestException(`Failed to get stats: ${error.message}`);
    }
  }

  @Post('translate')
  async translate(@Body() request: TranslateRequest): Promise<TranslateResponse> {
    const { sourceSystem, sourceCode, targetSystem } = request;

    // Validate required parameters
    if (!sourceSystem || !sourceCode || !targetSystem) {
      throw new BadRequestException('sourceSystem, sourceCode, and targetSystem are required');
    }

    this.logger.log(`Translate request: ${sourceCode} from ${sourceSystem} to ${targetSystem}`);

    try {
      // Step 1: Try HAPI FHIR $translate operation first
      const hapiResult = await this.hapiService.translateConcept(sourceSystem, sourceCode, targetSystem);
      
      if (hapiResult && this.extractHapiMappings(hapiResult, targetSystem).length > 0) {
        const mappings = this.extractHapiMappings(hapiResult, targetSystem);
        this.logger.log(`HAPI returned ${mappings.length} mappings`);
        return { sourceSystem, sourceCode, targetSystem, mappings };
      }

      // Step 2: Fallback to local database lookup
      this.logger.log('HAPI returned no mappings, falling back to local database');
      const localMappings = await this.findLocalMappings(sourceSystem, sourceCode, targetSystem);
      
      if (localMappings.length > 0) {
        this.logger.log(`Local database returned ${localMappings.length} mappings`);
        return { sourceSystem, sourceCode, targetSystem, mappings: localMappings };
      }

      // Step 3: No mappings found
      this.logger.log('No mappings found in HAPI or local database');
      return { sourceSystem, sourceCode, targetSystem, mappings: [] };

    } catch (error: any) {
      this.logger.error(`Translation failed: ${error.message}`, error.stack);
      throw new BadRequestException(`Translation failed: ${error.message}`);
    }
  }

  /**
   * Extract mappings from HAPI FHIR $translate response
   */
  private extractHapiMappings(hapiResult: any, targetSystem?: string): TranslateMapping[] {
    if (!hapiResult?.parameter) {
      return [];
    }

    const mappings: TranslateMapping[] = [];
    
    for (const param of hapiResult.parameter) {
      if (param.name === 'match' && param.part) {
        const mapping: Partial<TranslateMapping> = { provenance: 'HAPI FHIR' };
        
        for (const part of param.part) {
          switch (part.name) {
            case 'code':
              mapping.code = part.valueCode;
              break;
            case 'display':
              mapping.display = part.valueString;
              break;
            case 'equivalence':
              mapping.equivalence = part.valueCode || 'relatedto';
              break;
            case 'concept':
              // HAPI often returns a Coding as valueCoding here
              if ((part as any).valueCoding) {
                const vc = (part as any).valueCoding;
                // If targetSystem specified, prefer codes from that system
                if (!targetSystem || !vc.system || vc.system === targetSystem) {
                  mapping.code = mapping.code || vc.code;
                  mapping.display = mapping.display || vc.display;
                }
              }
              break;
          }
        }
        
        if (mapping.code) {
          mappings.push(mapping as TranslateMapping);
        }
      }
    }
    
    return mappings;
  }

  /**
   * Find mappings in local database
   */
  private async findLocalMappings(sourceSystem: string, sourceCode: string, targetSystem: string): Promise<TranslateMapping[]> {
    try {
      const normalizedSystem = this.normalizeSystem(sourceSystem);
      // Query for the concept with mappings
      const concept = await this.prisma['concept'].findUnique({
        where: {
          system_code: {
            system: normalizedSystem,
            code: sourceCode
          }
        },
        select: {
          mappings: true
        }
      });

      if (!concept?.mappings || !Array.isArray(concept.mappings)) {
        return [];
      }

      // Extract mappings that match the target system (for now, assuming ICD-11)
      const mappings: TranslateMapping[] = [];
      
      for (const mapping of concept.mappings as any[]) {
        if (mapping.code && mapping.code.match(/^XM[0-9A-Z]+$/)) {
          // This is an ICD-11 code pattern, check if target system matches
          if (targetSystem.includes('icd') || targetSystem.includes('who.int')) {
            mappings.push({
              code: mapping.code,
              display: mapping.display || mapping.code,
              equivalence: mapping.equivalence || 'relatedto',
              provenance: 'Local Database'
            });
          }
        }
      }

      return mappings;
    } catch (error) {
      this.logger.error('Error querying local mappings:', error);
      return [];
    }
  }

  /**
   * Normalize incoming sourceSystem values to match DB (e.g., URL -> short key)
   */
  private normalizeSystem(system: string): string {
    const s = (system || '').trim();
    if (!s) return s;
    const lower = s.toLowerCase();
    // If it's a URL and ends with /CodeSystem/NAMASTE, map to 'namaste'
    if (lower.includes('/codesystem/namaste') || lower.endsWith('namaste')) return 'namaste';
    // Otherwise return as-is
    return system;
  }
}
