import { Injectable, NestMiddleware, Logger, UnauthorizedException } from '@nestjs/common';
import { Request, Response, NextFunction } from 'express';
import { OIDCService } from './oidc.service';
import { JWTService } from './jwt.service';
import { AuthenticatedUser, ABHAClaims } from './auth.interfaces';

@Injectable()
export class ABHAMiddleware implements NestMiddleware {
  private readonly logger = new Logger(ABHAMiddleware.name);

  constructor(
    private readonly oidcService: OIDCService,
    private readonly jwtService: JWTService
  ) {}

  async use(req: Request, res: Response, next: NextFunction) {
    try {
      // Check if DEMO_MODE is enabled
      const demoMode = process.env['DEMO_MODE'] === 'true';
      
      if (demoMode) {
        this.logger.log('DEMO_MODE enabled - bypassing ABHA authentication');
        req.user = this.createDemoUser();
        return next();
      }

      // Extract Bearer token from Authorization header
      const authHeader = req.headers.authorization;
      if (!authHeader || !authHeader.startsWith('Bearer ')) {
        throw new UnauthorizedException('Missing or invalid Authorization header');
      }

      const token = authHeader.substring(7); // Remove 'Bearer ' prefix
      if (!token) {
        throw new UnauthorizedException('Missing JWT token');
      }

      // Validate and process the JWT
      const user = await this.validateJWT(token);
      req.user = user;

      this.logger.log(`Authenticated user: ${user.sub} (ABHA: ${user.abha_number || 'N/A'})`);
      next();
    } catch (error: any) {
      this.logger.error('Authentication failed:', error.message || error);
      
      if (error instanceof UnauthorizedException) {
        res.status(401).json({
          statusCode: 401,
          message: error.message,
          error: 'Unauthorized'
        });
      } else {
        res.status(401).json({
          statusCode: 401,
          message: 'Authentication failed',
          error: 'Unauthorized'
        });
      }
    }
  }

  /**
   * Validate JWT token against ABHA OIDC provider
   */
  private async validateJWT(token: string): Promise<AuthenticatedUser> {
    try {
      // Parse JWT to get header and claims
      const { header, payload } = this.jwtService.parseJWT(token);

      // Get ABHA OIDC configuration
      const abhaOidcUrl = process.env['ABHA_OIDC_URL'];
      if (!abhaOidcUrl) {
        throw new Error('ABHA_OIDC_URL environment variable not configured');
      }

      // Handle test/mock JWKS URL for demo
      const testJwksUrl = process.env['TEST_ABHA_JWKS_URL'];
      let jwks;
      let expectedIssuer = abhaOidcUrl;

      if (testJwksUrl) {
        this.logger.log('Using test JWKS URL for validation');
        jwks = await this.oidcService.getJWKS(testJwksUrl);
        // For test mode, allow flexible issuer validation
        if (process.env['TEST_MODE'] === 'true') {
          expectedIssuer = payload.iss; // Accept the issuer from the token
        }
      } else {
        // Production mode: use OIDC discovery
        const { config, jwks: discoveredJwks } = await this.oidcService.getOIDCConfigAndJWKS(abhaOidcUrl);
        jwks = discoveredJwks;
        expectedIssuer = config.issuer;
      }

      // Find the appropriate JWK for signature verification
      if (!header.kid) {
        throw new Error('JWT header missing key ID (kid)');
      }

      const jwk = this.oidcService.findJWKByKid(jwks, header.kid);
      if (!jwk) {
        throw new Error(`JWK not found for key ID: ${header.kid}`);
      }

      // Verify JWT signature
      const signatureValid = await this.jwtService.verifyJWTSignature(token, jwk);
      if (!signatureValid) {
        throw new Error('Invalid JWT signature');
      }

      // Validate claims
      const expectedAudience = process.env['ABHA_AUDIENCE'] || 'terminology-api';
      const claimsValidation = this.jwtService.validateClaims(payload, expectedIssuer, expectedAudience);
      
      if (!claimsValidation.valid) {
        throw new Error(`JWT claims validation failed: ${claimsValidation.error}`);
      }

      // Create authenticated user object
      return this.createUserFromClaims(payload);
    } catch (error: any) {
      throw new UnauthorizedException(`JWT validation failed: ${error.message || error}`);
    }
  }

  /**
   * Create authenticated user object from JWT claims
   */
  private createUserFromClaims(claims: ABHAClaims): AuthenticatedUser {
    return {
      sub: claims.sub,
      abha_number: claims.abha_number,
      abha_address: claims.abha_address,
      name: claims.name,
      scope: claims.scope,
      client_id: claims.client_id,
      claims
    };
  }

  /**
   * Create demo user for testing
   */
  private createDemoUser(): AuthenticatedUser {
    const demoClaims: ABHAClaims = {
      iss: 'https://demo.abha.gov.in',
      sub: 'demo-user-123',
      aud: 'terminology-api',
      exp: Math.floor(Date.now() / 1000) + 3600,
      iat: Math.floor(Date.now() / 1000),
      abha_number: '12-3456-7890-1234',
      name: 'Demo User',
      scope: 'openid profile',
      client_id: 'demo-client'
    };

    return this.createUserFromClaims(demoClaims);
  }
}

/**
 * Factory function to create ABHA middleware
 * Can be used with app.use() for global protection or applied to specific routes
 */
export function createABHAMiddleware(oidcService: OIDCService, jwtService: JWTService) {
  const middleware = new ABHAMiddleware(oidcService, jwtService);
  return (req: Request, res: Response, next: NextFunction) => {
    return middleware.use(req, res, next);
  };
}
