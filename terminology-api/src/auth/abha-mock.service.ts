import { Injectable, Logger } from '@nestjs/common';
import { AuthenticatedUser, ABHAClaims } from './auth.interfaces';
import * as crypto from 'crypto';

export interface MockConsentArtifact {
  consentId: string;
  patientId: string; // ABHA number
  purpose: 'TREATMENT' | 'RESEARCH' | 'VIEW';
  dataTypes: string[];
  status: 'GRANTED';
  validFrom: string;
  validTo: string;
  signedArtifact: string;
  hipId: string;
  hiuId: string;
}

@Injectable()
export class ABHAMockService {
  private readonly logger = new Logger(ABHAMockService.name);
  private readonly mockJWKS = this.generateMockJWKS();
  private readonly consentStore = new Map<string, MockConsentArtifact>();

  constructor() {
    // Pre-populate with demo consents
    this.initializeDemoConsents();
  }

  /**
   * Generate mock JWKS for local JWT signing
   */
  private generateMockJWKS() {
    return {
      keys: [
        {
          kty: "RSA",
          use: "sig",
          kid: "abha-mock-key-1",
          alg: "RS256",
          n: "0vx7agoebGcQSuuPiLJXZptN9nndrQmbXEps2aiAFbWhM78LhWx4cbbfAAtVT86zwu1RK7aPFFxuhDR1L6tSoc_BJECPebWKRXjBZCiFV4n3oknjhMstn64tZ_2W-5JsGY4Hc5n9yBXArwl93lqt7_RN5w6Cf0h4QyQ5v-65YGjQR0_FDW2QvzqY368QQMicAtaSqzs8KJZgnYb9c7d0zgdAZHzu6qMQvRL5hajrn1n91CbOpbISD08qNLyrdkt-bFTWhAI4vMQFh6WeZu0fM4lFd2NcRwr3XPksINHaQ-G_xBniIqbw0Ls1jF44-csFCur-kEgU8awapJzKnqDKgw",
          e: "AQAB"
        }
      ]
    };
  }

  /**
   * Generate valid ABHA JWT token for demo
   */
  generateValidABHAToken(abhaNumber?: string, scopes?: string[]): string {
    const now = Math.floor(Date.now() / 1000);
    
    const header = {
      alg: 'RS256',
      typ: 'JWT',
      kid: 'abha-mock-key-1'
    };

    const payload: ABHAClaims = {
      iss: 'https://abha.gov.in',
      sub: `abha-user-${abhaNumber || '12-3456-7890-1234'}`,
      aud: 'terminology-api',
      exp: now + 3600, // 1 hour
      iat: now,
      nbf: now,
      jti: `jwt-${Date.now()}`,
      abha_number: abhaNumber || '12-3456-7890-1234',
      abha_address: `user.${abhaNumber?.replace(/-/g, '') || '123456789012'}@sbx`,
      name: 'ABHA Test User',
      gender: 'M',
      date_of_birth: '1990-01-01',
      scope: (scopes || ['openid', 'profile', 'abha_id', 'ehr.read', 'ehr.write']).join(' '),
      client_id: 'terminology-api-client'
    };

    const headerB64 = this.base64UrlEncode(JSON.stringify(header));
    const payloadB64 = this.base64UrlEncode(JSON.stringify(payload));
    
    // Create mock signature (not cryptographically secure, just for demo)
    const message = `${headerB64}.${payloadB64}`;
    const signature = this.base64UrlEncode(crypto.createHash('sha256').update(message + 'abha-mock-secret').digest().toString('base64'));
    
    return `${headerB64}.${payloadB64}.${signature}`;
  }

  /**
   * Generate expired ABHA token
   */
  generateExpiredABHAToken(): string {
    const now = Math.floor(Date.now() / 1000);
    
    const header = {
      alg: 'RS256',
      typ: 'JWT',
      kid: 'abha-mock-key-1'
    };

    const payload: ABHAClaims = {
      iss: 'https://abha.gov.in',
      sub: 'expired-abha-user',
      aud: 'terminology-api',
      exp: now - 3600, // Expired 1 hour ago
      iat: now - 7200, // Issued 2 hours ago
      abha_number: '99-9999-9999-9999',
      name: 'Expired User',
      scope: 'openid profile'
    };

    const headerB64 = this.base64UrlEncode(JSON.stringify(header));
    const payloadB64 = this.base64UrlEncode(JSON.stringify(payload));
    const signature = this.base64UrlEncode('expired_signature');
    
    return `${headerB64}.${payloadB64}.${signature}`;
  }

  /**
   * Generate token with insufficient scopes
   */
  generateLimitedScopeToken(): string {
    const now = Math.floor(Date.now() / 1000);
    
    const header = {
      alg: 'RS256',
      typ: 'JWT',
      kid: 'abha-mock-key-1'
    };

    const payload: ABHAClaims = {
      iss: 'https://abha.gov.in',
      sub: 'limited-scope-user',
      aud: 'terminology-api',
      exp: now + 3600,
      iat: now,
      abha_number: '88-8888-8888-8888',
      name: 'Limited Scope User',
      scope: 'openid profile' // Missing ehr.write scope
    };

    const headerB64 = this.base64UrlEncode(JSON.stringify(header));
    const payloadB64 = this.base64UrlEncode(JSON.stringify(payload));
    const signature = this.base64UrlEncode('limited_signature');
    
    return `${headerB64}.${payloadB64}.${signature}`;
  }

  /**
   * Get mock JWKS
   */
  getMockJWKS() {
    return this.mockJWKS;
  }

  /**
   * Validate mock ABHA token (simplified validation for demo)
   */
  validateMockToken(token: string): { valid: boolean; user?: AuthenticatedUser; error?: string } {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        return { valid: false, error: 'Invalid JWT format' };
      }

      const header = JSON.parse(this.base64UrlDecode(parts[0]!));
      const payload = JSON.parse(this.base64UrlDecode(parts[1]!)) as ABHAClaims;

      // Check if it's our mock token
      if (header.kid !== 'abha-mock-key-1') {
        return { valid: false, error: 'Unknown key ID' };
      }

      // Basic validation
      const now = Math.floor(Date.now() / 1000);
      if (payload.exp && payload.exp <= now) {
        return { valid: false, error: 'Token expired' };
      }

      if (payload.aud !== 'terminology-api') {
        return { valid: false, error: 'Invalid audience' };
      }

      if (payload.iss !== 'https://abha.gov.in') {
        return { valid: false, error: 'Invalid issuer' };
      }

      // Create user object
      const user: AuthenticatedUser = {
        sub: payload.sub,
        abha_number: payload.abha_number,
        abha_address: payload.abha_address,
        name: payload.name,
        scope: payload.scope,
        client_id: payload.client_id,
        claims: payload
      };

      return { valid: true, user };
    } catch (error) {
      return { valid: false, error: 'Token parsing failed' };
    }
  }

  /**
   * Initialize demo consents
   */
  private initializeDemoConsents(): void {
    const demoConsents: MockConsentArtifact[] = [
      {
        consentId: 'CONSENT-DEMO-001',
        patientId: '12-3456-7890-1234',
        purpose: 'TREATMENT',
        dataTypes: ['Encounter', 'Observation', 'DiagnosticReport', 'Condition'],
        status: 'GRANTED',
        validFrom: new Date().toISOString(),
        validTo: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(), // 1 year
        signedArtifact: this.generateSignedArtifact('CONSENT-DEMO-001'),
        hipId: 'HIP-TERMINOLOGY-API',
        hiuId: 'HIU-TERMINOLOGY-API'
      },
      {
        consentId: 'CONSENT-DEMO-002',
        patientId: '12-3456-7890-1234',
        purpose: 'RESEARCH',
        dataTypes: ['CodeSystem', 'ConceptMap', 'ValueSet'],
        status: 'GRANTED',
        validFrom: new Date().toISOString(),
        validTo: new Date(Date.now() + 180 * 24 * 60 * 60 * 1000).toISOString(), // 6 months
        signedArtifact: this.generateSignedArtifact('CONSENT-DEMO-002'),
        hipId: 'HIP-TERMINOLOGY-API',
        hiuId: 'HIU-TERMINOLOGY-API'
      }
    ];

    demoConsents.forEach(consent => {
      this.consentStore.set(consent.consentId, consent);
    });

    this.logger.log(`Initialized ${demoConsents.length} demo consent artifacts`);
  }

  /**
   * Get consent artifact
   */
  getConsentArtifact(consentId: string): MockConsentArtifact | undefined {
    return this.consentStore.get(consentId);
  }

  /**
   * Find valid consent for patient and purpose
   */
  findValidConsent(patientId: string, purpose: string, dataTypes: string[]): MockConsentArtifact | undefined {
    for (const consent of this.consentStore.values()) {
      if (consent.patientId === patientId && 
          consent.purpose === purpose && 
          consent.status === 'GRANTED' &&
          new Date(consent.validTo) > new Date() &&
          dataTypes.every(type => consent.dataTypes.includes(type))) {
        return consent;
      }
    }
    return undefined;
  }

  /**
   * Create new consent artifact
   */
  createConsentArtifact(
    patientId: string, 
    purpose: 'TREATMENT' | 'RESEARCH' | 'VIEW', 
    dataTypes: string[]
  ): MockConsentArtifact {
    const consentId = `CONSENT-${Date.now()}-${Math.random().toString(36).substr(2, 9)}`;
    
    const consent: MockConsentArtifact = {
      consentId,
      patientId,
      purpose,
      dataTypes,
      status: 'GRANTED',
      validFrom: new Date().toISOString(),
      validTo: new Date(Date.now() + 365 * 24 * 60 * 60 * 1000).toISOString(),
      signedArtifact: this.generateSignedArtifact(consentId),
      hipId: 'HIP-TERMINOLOGY-API',
      hiuId: 'HIU-TERMINOLOGY-API'
    };

    this.consentStore.set(consentId, consent);
    this.logger.log(`Created consent artifact: ${consentId} for patient ${patientId}`);
    
    return consent;
  }

  /**
   * Generate signed consent artifact (mock)
   */
  private generateSignedArtifact(consentId: string): string {
    const artifact = {
      consentId,
      signedAt: new Date().toISOString(),
      signature: 'ABHA_MOCK_SIGNATURE',
      algorithm: 'RS256',
      issuer: 'MOCK_CONSENT_MANAGER'
    };

    return Buffer.from(JSON.stringify(artifact)).toString('base64');
  }

  /**
   * Get all consents for a patient
   */
  getPatientConsents(patientId: string): MockConsentArtifact[] {
    return Array.from(this.consentStore.values()).filter(
      consent => consent.patientId === patientId
    );
  }

  /**
   * Base64 URL encode
   */
  private base64UrlEncode(str: string): string {
    return Buffer.from(str)
      .toString('base64')
      .replace(/\+/g, '-')
      .replace(/\//g, '_')
      .replace(/=/g, '');
  }

  /**
   * Base64 URL decode
   */
  private base64UrlDecode(str: string): string {
    // Add padding if needed
    let padded = str;
    while (padded.length % 4) {
      padded += '=';
    }
    
    // Replace URL-safe characters
    const base64 = padded.replace(/-/g, '+').replace(/_/g, '/');
    
    return Buffer.from(base64, 'base64').toString('utf8');
  }
}
