import { Injectable, CanActivate, ExecutionContext, UnauthorizedException, Logger } from '@nestjs/common';
import { Request } from 'express';
import { ABHAMockService } from './abha-mock.service';
import { AuthenticatedUser } from './auth.interfaces';

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
      abhaScope?: string[];
      consentRequired?: boolean;
      consentPurpose?: string;
      consentDataTypes?: string[];
    }
  }
}

@Injectable()
export class ABHAAuthGuard implements CanActivate {
  private readonly logger = new Logger(ABHAAuthGuard.name);

  constructor(private readonly abhaMockService: ABHAMockService) {}

  async canActivate(context: ExecutionContext): Promise<boolean> {
    const request = context.switchToHttp().getRequest<Request>();

    try {
      // Check if DEMO_MODE is enabled for complete bypass
      const demoMode = process.env['DEMO_MODE'] === 'true';
      
      if (demoMode) {
        this.logger.log('DEMO_MODE enabled - using demo ABHA user');
        request.user = this.createDemoUser();
        request.abhaScope = ['openid', 'profile', 'abha_id', 'ehr.read', 'ehr.write'];
        this.setConsentContext(request);
        return true;
      }

      // Extract Bearer token from Authorization header
      const authHeader = request.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        throw new UnauthorizedException('Missing or invalid Authorization header. ABHA JWT token required.');
      }

      const token = authHeader.substring(7); // Remove 'Bearer ' prefix
      if (!token) {
        throw new UnauthorizedException('Missing ABHA JWT token');
      }

      // Validate ABHA token using mock service
      const validation = this.abhaMockService.validateMockToken(token);
      
      if (!validation.valid) {
        throw new UnauthorizedException(`ABHA token validation failed: ${validation.error}`);
      }

      request.user = validation.user!;
      
      // Extract and validate scopes
      request.abhaScope = this.extractScopes(validation.user!.scope || '');
      this.validateRequiredScopes(request.abhaScope, request.path);

      // Set consent context
      this.setConsentContext(request);

      this.logger.log(`ABHA authenticated: ${request.user.sub} (ABHA: ${request.user.abha_number}) - Scopes: ${request.abhaScope.join(', ')}`);
      return true;
    } catch (error: any) {
      this.logger.error('ABHA authentication failed:', error.message);
      throw new UnauthorizedException({
        message: error.message || 'ABHA authentication failed',
        error: 'Unauthorized',
        abha_compliant: true,
        required_scopes: this.getRequiredScopes(request.path),
        help: 'Use valid ABHA JWT token with required scopes'
      });
    }
  }

  /**
   * Extract scopes from scope string
   */
  private extractScopes(scopeString: string): string[] {
    if (!scopeString) return [];
    return scopeString.split(' ').filter(scope => scope.length > 0);
  }

  /**
   * Validate required scopes for specific endpoints
   */
  private validateRequiredScopes(userScopes: string[], path: string): void {
    const requiredScopes = this.getRequiredScopes(path);
    
    const missingScopes = requiredScopes.filter(scope => !userScopes.includes(scope));
    
    if (missingScopes.length > 0) {
      throw new UnauthorizedException(
        `Missing required ABHA scopes: ${missingScopes.join(', ')}. User has: ${userScopes.join(', ')}`
      );
    }
  }

  /**
   * Get required scopes for endpoints
   */
  private getRequiredScopes(path: string): string[] {
    if (path.includes('/encounter/upload')) {
      return ['ehr.write', 'abha_id'];
    }
    if (path.includes('/admin/ingest')) {
      return ['ehr.write', 'profile'];
    }
    if (path.includes('/terminology/translate')) {
      return ['ehr.read', 'abha_id'];
    }
    if (path.includes('/audit/logs')) {
      return ['ehr.read'];
    }
    
    // Default scopes for any protected endpoint
    return ['profile', 'abha_id'];
  }

  /**
   * Set consent context for the request
   */
  private setConsentContext(request: Request): void {
    const path = request.path;
    const method = request.method;

    if (path.includes('/encounter/upload') && method === 'POST') {
      request.consentRequired = true;
      request.consentPurpose = 'TREATMENT';
      request.consentDataTypes = ['Encounter', 'Observation', 'DiagnosticReport'];
    } else if (path.includes('/admin/ingest') && method === 'POST') {
      request.consentRequired = true;
      request.consentPurpose = 'RESEARCH';
      request.consentDataTypes = ['CodeSystem', 'ConceptMap'];
    } else {
      request.consentRequired = false;
      request.consentPurpose = 'VIEW';
      request.consentDataTypes = [];
    }
  }

  /**
   * Create demo user for testing
   */
  private createDemoUser(): AuthenticatedUser {
    return {
      sub: 'demo-abha-user-123',
      abha_number: '12-3456-7890-1234',
      abha_address: 'demo.user@sbx',
      name: 'Demo ABHA User',
      scope: 'openid profile abha_id ehr.read ehr.write',
      client_id: 'demo-client',
      claims: {
        iss: 'https://abha.gov.in',
        sub: 'demo-abha-user-123',
        aud: 'terminology-api',
        exp: Math.floor(Date.now() / 1000) + 3600,
        iat: Math.floor(Date.now() / 1000),
        abha_number: '12-3456-7890-1234',
        abha_address: 'demo.user@sbx',
        name: 'Demo ABHA User',
        gender: 'M',
        date_of_birth: '1990-01-01',
        scope: 'openid profile abha_id ehr.read ehr.write',
        client_id: 'demo-client'
      }
    };
  }
}
