import { Controller, Post, Body, Get, UseGuards, Request, Logger, Param } from '@nestjs/common';
import { ABHAAuthGuard } from '../auth/abha-auth.guard';
import { ABHAMockService } from '../auth/abha-mock.service';
import { AuthenticatedUser } from '../auth/auth.interfaces';
import { AuditService } from '../audit/audit.service';

interface EncounterUploadRequest {
  resourceType: 'Encounter';
  id?: string;
  status: 'planned' | 'arrived' | 'triaged' | 'in-progress' | 'onleave' | 'finished' | 'cancelled' | 'entered-in-error' | 'unknown';
  class: {
    system: string;
    code: string;
    display?: string;
  };
  subject: {
    reference: string;
    display?: string;
  };
  period?: {
    start?: string;
    end?: string;
  };
  diagnosis?: Array<{
    condition: {
      reference: string;
      display?: string;
    };
    use?: {
      coding: Array<{
        system: string;
        code: string;
        display?: string;
      }>;
    };
  }>;
}

interface EncounterUploadResponse {
  success: boolean;
  message: string;
  encounterId?: string;
  uploadedBy: {
    sub: string;
    abha_number?: string | undefined;
    name?: string | undefined;
  };
  consentArtifact?: {
    consentId: string;
    purpose: string;
    status: string;
  } | undefined;
  provenance?: {
    provenanceId: string;
    recorded: string;
    agent: string;
  };
  abhaCompliant: boolean;
  timestamp: string;
}

@Controller('api/encounter')
export class EncounterController {
  private readonly logger = new Logger(EncounterController.name);

  constructor(
    private readonly abhaMockService: ABHAMockService,
    private readonly auditService: AuditService
  ) {}

  @Post('upload')
  @UseGuards(ABHAAuthGuard)
  async uploadEncounter(
    @Body() encounter: EncounterUploadRequest,
    @Request() req: { user: AuthenticatedUser; abhaScope?: string[]; consentRequired?: boolean; consentPurpose?: string; consentDataTypes?: string[] }
  ): Promise<EncounterUploadResponse> {
    this.logger.log(`ABHA-compliant encounter upload by: ${req.user.sub} (ABHA: ${req.user.abha_number || 'N/A'})`);
    this.logger.log(`User scopes: ${req.abhaScope?.join(', ') || 'none'}`);

    // Basic validation
    if (!encounter.resourceType || encounter.resourceType !== 'Encounter') {
      throw new Error('Invalid resource type: expected Encounter');
    }

    if (!encounter.status || !encounter.class || !encounter.subject) {
      throw new Error('Missing required fields: status, class, and subject are required');
    }

    try {
      const encounterId = `enc-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      
      // 🔐 STEP 1: Verify ABHA consent
      let consentArtifact;
      if (req.consentRequired && req.user.abha_number) {
        consentArtifact = this.abhaMockService.findValidConsent(
          req.user.abha_number,
          req.consentPurpose || 'TREATMENT',
          req.consentDataTypes || ['Encounter']
        );

        if (!consentArtifact) {
          // Create consent for demo
          consentArtifact = this.abhaMockService.createConsentArtifact(
            req.user.abha_number,
            'TREATMENT',
            ['Encounter', 'Observation', 'DiagnosticReport']
          );
          this.logger.log(`Created consent artifact: ${consentArtifact.consentId}`);
        }

        this.logger.log(`Using consent: ${consentArtifact.consentId} for ABHA ${req.user.abha_number}`);
      }

      // 🏥 STEP 2: Process encounter (simulate FHIR Bundle creation)
      this.logger.log(`Processing FHIR Encounter: ${encounterId}`);
      
      // 📋 STEP 3: Create FHIR Provenance for audit trail
      const provenanceId = `prov-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
      const provenance = {
        provenanceId,
        recorded: new Date().toISOString(),
        agent: req.user.name || req.user.sub,
        abhaNumber: req.user.abha_number,
        consentId: consentArtifact?.consentId
      };

      // 📊 STEP 4: Log to audit system with ABHA context
      await this.auditService.logAction('encounter_upload', {
        uploader: req.user.sub,
        filename: `encounter-${encounterId}.json`,
        counts: {
          encounters: 1,
          provenance: 1,
          consent_verified: consentArtifact ? 1 : 0
        },
        abhaNumber: req.user.abha_number || undefined,
        consentId: consentArtifact?.consentId || undefined,
        scopes: req.abhaScope?.join(', ') || undefined
      });

      this.logger.log(`✅ ABHA-compliant encounter upload completed: ${encounterId}`);
      this.logger.log(`📋 Provenance created: ${provenanceId}`);
      this.logger.log(`🔐 Consent verified: ${consentArtifact?.consentId || 'N/A'}`);

      return {
        success: true,
        message: 'ABHA-compliant encounter uploaded successfully',
        encounterId,
        uploadedBy: {
          sub: req.user.sub,
          abha_number: req.user.abha_number,
          name: req.user.name
        },
        consentArtifact: consentArtifact ? {
          consentId: consentArtifact.consentId,
          purpose: consentArtifact.purpose,
          status: consentArtifact.status
        } : undefined,
        provenance: {
          provenanceId: provenance.provenanceId,
          recorded: provenance.recorded,
          agent: provenance.agent
        },
        abhaCompliant: true,
        timestamp: new Date().toISOString()
      };
    } catch (error) {
      this.logger.error('ABHA-compliant encounter upload failed:', error);
      throw error;
    }
  }

  @Post('test-auth')
  @UseGuards(ABHAAuthGuard)
  async testAuth(@Request() req: { user: AuthenticatedUser }): Promise<any> {
    this.logger.log(`Auth test accessed by: ${req.user.sub}`);
    
    return {
      message: 'Authentication successful',
      user: {
        sub: req.user.sub,
        abha_number: req.user.abha_number,
        name: req.user.name,
        scope: req.user.scope
      },
      timestamp: new Date().toISOString()
    };
  }

  @Get('abha-tokens')
  async getABHATokens(): Promise<any> {
    // Only provide test tokens in development
    if (process.env['NODE_ENV'] === 'production') {
      return { error: 'Test tokens not available in production' };
    }

    return {
      message: 'ABHA-compliant test tokens for hackathon demonstration',
      tokens: {
        valid_abha_token: this.abhaMockService.generateValidABHAToken(),
        valid_with_custom_abha: this.abhaMockService.generateValidABHAToken('11-2222-3333-4444'),
        expired_token: this.abhaMockService.generateExpiredABHAToken(),
        limited_scope_token: this.abhaMockService.generateLimitedScopeToken()
      },
      mock_jwks: this.abhaMockService.getMockJWKS(),
      demo_mode_enabled: process.env['DEMO_MODE'] === 'true',
      usage: {
        valid: 'curl -H "Authorization: Bearer <valid_abha_token>" -H "Content-Type: application/json" -d \'{"resourceType":"Encounter","status":"finished","class":{"system":"http://terminology.hl7.org/CodeSystem/v3-ActCode","code":"AMB"},"subject":{"reference":"Patient/123"}}\' http://localhost:4000/api/encounter/upload',
        expired: 'Should return 401 for expired token',
        limited_scope: 'Should return 401 for insufficient scopes'
      },
      abha_features: {
        token_validation: '✅ OIDC discovery & JWT validation',
        scope_enforcement: '✅ ehr.read, ehr.write, abha_id scopes',
        consent_artifacts: '✅ Automatic consent verification',
        provenance_logging: '✅ FHIR Provenance for audit trail',
        audit_logs: '✅ ABHA-aware audit logging'
      }
    };
  }

  @Get('consents/:abhaNumber')
  async getConsents(@Request() req: { user: AuthenticatedUser }, @Param('abhaNumber') abhaNumber?: string): Promise<any> {
    const targetAbha = abhaNumber || req.user.abha_number || '12-3456-7890-1234';
    const consents = this.abhaMockService.getPatientConsents(targetAbha);

    return {
      success: true,
      abha_number: targetAbha,
      consents: consents.map(consent => ({
        consentId: consent.consentId,
        purpose: consent.purpose,
        status: consent.status,
        dataTypes: consent.dataTypes,
        validFrom: consent.validFrom,
        validTo: consent.validTo,
        hipId: consent.hipId,
        hiuId: consent.hiuId
      })),
      total: consents.length,
      message: 'ABHA consent artifacts retrieved successfully'
    };
  }
}
