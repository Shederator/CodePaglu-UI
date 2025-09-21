import { Injectable, Logger } from '@nestjs/common';
import { JWTService } from './jwt.service';
import { ABHAClaims } from './auth.interfaces';

@Injectable()
export class TestJWTService {
  private readonly logger = new Logger(TestJWTService.name);

  constructor(private readonly jwtService: JWTService) {}

  /**
   * Generate a valid test JWT for demo purposes
   */
  generateValidTestJWT(): string {
    const claims: Partial<ABHAClaims> = {
      sub: 'test-user-12345',
      abha_number: '12-3456-7890-1234',
      abha_address: 'test.user@sbx',
      name: 'Test User',
      scope: 'openid profile',
      client_id: 'terminology-api-client'
    };

    return this.jwtService.generateTestJWT(claims);
  }

  /**
   * Generate an expired test JWT
   */
  generateExpiredTestJWT(): string {
    const now = Math.floor(Date.now() / 1000);
    const claims: Partial<ABHAClaims> = {
      sub: 'expired-user-12345',
      exp: now - 3600, // Expired 1 hour ago
      iat: now - 7200, // Issued 2 hours ago
      abha_number: '12-3456-7890-5678',
      name: 'Expired User'
    };

    return this.jwtService.generateTestJWT(claims);
  }

  /**
   * Generate test JWT with invalid audience
   */
  generateInvalidAudienceJWT(): string {
    const claims: Partial<ABHAClaims> = {
      sub: 'invalid-aud-user',
      aud: 'wrong-audience',
      abha_number: '12-3456-7890-9999',
      name: 'Invalid Audience User'
    };

    return this.jwtService.generateTestJWT(claims);
  }

  /**
   * Log test tokens for manual testing
   */
  logTestTokens(): void {
    const validToken = this.generateValidTestJWT();
    const expiredToken = this.generateExpiredTestJWT();
    const invalidAudToken = this.generateInvalidAudienceJWT();

    this.logger.log('=== TEST TOKENS FOR MANUAL TESTING ===');
    this.logger.log(`Valid Token: ${validToken}`);
    this.logger.log(`Expired Token: ${expiredToken}`);
    this.logger.log(`Invalid Audience Token: ${invalidAudToken}`);
    this.logger.log('========================================');
  }
}
