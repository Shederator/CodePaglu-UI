import { Injectable, Logger } from '@nestjs/common';
import { JWTHeader, ABHAClaims, JWK } from './auth.interfaces';
import * as crypto from 'crypto';

@Injectable()
export class JWTService {
  private readonly logger = new Logger(JWTService.name);

  /**
   * Parse JWT without verification (for header and payload inspection)
   */
  parseJWT(token: string): { header: JWTHeader; payload: ABHAClaims; signature: string } {
    const parts = token.split('.');
    if (parts.length !== 3) {
      throw new Error('Invalid JWT format');
    }

    try {
      const header = JSON.parse(this.base64UrlDecode(parts[0]!)) as JWTHeader;
      const payload = JSON.parse(this.base64UrlDecode(parts[1]!)) as ABHAClaims;
      const signature = parts[2]!;

      return { header, payload, signature };
    } catch (error: any) {
      throw new Error(`Failed to parse JWT: ${error.message || error}`);
    }
  }

  /**
   * Verify JWT signature using JWK
   */
  async verifyJWTSignature(token: string, jwk: JWK): Promise<boolean> {
    try {
      const parts = token.split('.');
      if (parts.length !== 3) {
        return false;
      }

      const header = JSON.parse(this.base64UrlDecode(parts[0]!)) as JWTHeader;
      const payload = parts[0] + '.' + parts[1];
      const signature = this.base64UrlDecode(parts[2]!);

      // Only support RS256 for now
      if (header.alg !== 'RS256') {
        this.logger.warn(`Unsupported JWT algorithm: ${header.alg}`);
        return false;
      }

      if (jwk.kty !== 'RSA') {
        this.logger.warn(`Unsupported JWK key type: ${jwk.kty}`);
        return false;
      }

      // Convert JWK to public key
      const publicKey = this.jwkToPublicKey(jwk);
      
      // Verify signature
      const verifier = crypto.createVerify('RSA-SHA256');
      verifier.update(payload);
      
      return verifier.verify(publicKey, signature);
    } catch (error) {
      this.logger.error('JWT signature verification failed:', error);
      return false;
    }
  }

  /**
   * Validate JWT claims
   */
  validateClaims(
    claims: ABHAClaims, 
    expectedIssuer: string, 
    expectedAudience: string | string[]
  ): { valid: boolean; error?: string } {
    const now = Math.floor(Date.now() / 1000);

    // Check expiration
    if (!claims.exp || claims.exp <= now) {
      return { valid: false, error: 'Token expired' };
    }

    // Check not before (if present)
    if (claims.nbf && claims.nbf > now) {
      return { valid: false, error: 'Token not yet valid' };
    }

    // Check issuer
    if (claims.iss !== expectedIssuer) {
      return { valid: false, error: `Invalid issuer: expected ${expectedIssuer}, got ${claims.iss}` };
    }

    // Check audience
    const audiences = Array.isArray(claims.aud) ? claims.aud : [claims.aud];
    const expectedAuds = Array.isArray(expectedAudience) ? expectedAudience : [expectedAudience];
    
    const audienceMatch = expectedAuds.some(expected => audiences.includes(expected));
    if (!audienceMatch) {
      return { valid: false, error: `Invalid audience: expected one of ${expectedAuds.join(', ')}, got ${audiences.join(', ')}` };
    }

    // Check issued at (basic sanity check - not too far in the future)
    if (claims.iat && claims.iat > now + 300) { // 5 minutes tolerance
      return { valid: false, error: 'Token issued too far in the future' };
    }

    return { valid: true };
  }

  /**
   * Convert JWK to Node.js crypto public key
   */
  private jwkToPublicKey(jwk: JWK): crypto.KeyLike {
    if (jwk.kty !== 'RSA' || !jwk.n || !jwk.e) {
      throw new Error('Invalid RSA JWK');
    }

    // Convert base64url to buffer
    const nBuffer = this.base64UrlDecodeToBuffer(jwk.n);
    const eBuffer = this.base64UrlDecodeToBuffer(jwk.e);

    // Create RSA public key
    const keyObject = crypto.createPublicKey({
      key: {
        kty: 'RSA',
        n: nBuffer.toString('base64'),
        e: eBuffer.toString('base64')
      },
      format: 'jwk'
    });

    return keyObject;
  }

  /**
   * Base64 URL decode to string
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

  /**
   * Base64 URL decode to buffer
   */
  private base64UrlDecodeToBuffer(str: string): Buffer {
    // Add padding if needed
    let padded = str;
    while (padded.length % 4) {
      padded += '=';
    }
    
    // Replace URL-safe characters
    const base64 = padded.replace(/-/g, '+').replace(/_/g, '/');
    
    return Buffer.from(base64, 'base64');
  }

  /**
   * Generate a test JWT for demo purposes
   */
  generateTestJWT(claims: Partial<ABHAClaims>): string {
    const now = Math.floor(Date.now() / 1000);
    
    const header: JWTHeader = {
      alg: 'RS256',
      typ: 'JWT',
      kid: 'test-key-1'
    };

    const payload: ABHAClaims = {
      iss: 'https://demo.abha.gov.in',
      sub: 'test-user-123',
      aud: 'terminology-api',
      exp: now + 3600, // 1 hour
      iat: now,
      abha_number: '12-3456-7890-1234',
      name: 'Test User',
      scope: 'openid profile',
      ...claims
    };

    const headerB64 = this.base64UrlEncode(JSON.stringify(header));
    const payloadB64 = this.base64UrlEncode(JSON.stringify(payload));
    
    // For demo, create a simple signature (not cryptographically secure)
    const message = `${headerB64}.${payloadB64}`;
    const signature = this.base64UrlEncode(crypto.createHash('sha256').update(message + 'demo-secret').digest().toString('base64'));
    
    return `${headerB64}.${payloadB64}.${signature}`;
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
}
