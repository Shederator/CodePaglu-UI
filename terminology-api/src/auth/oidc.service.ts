import { Injectable, Logger } from '@nestjs/common';
import { OIDCDiscoveryDocument, JWKS, JWK } from './auth.interfaces';

@Injectable()
export class OIDCService {
  private readonly logger = new Logger(OIDCService.name);
  private discoveryCache = new Map<string, { data: OIDCDiscoveryDocument; expires: number }>();
  private jwksCache = new Map<string, { data: JWKS; expires: number }>();
  private readonly CACHE_TTL = 3600000; // 1 hour in milliseconds

  /**
   * Discover OIDC configuration from the well-known endpoint
   */
  async discoverOIDCConfiguration(issuerUrl: string): Promise<OIDCDiscoveryDocument> {
    const cacheKey = issuerUrl;
    const cached = this.discoveryCache.get(cacheKey);
    
    if (cached && cached.expires > Date.now()) {
      this.logger.debug(`Using cached OIDC discovery for ${issuerUrl}`);
      return cached.data;
    }

    try {
      const wellKnownUrl = `${issuerUrl.replace(/\/$/, '')}/.well-known/openid-configuration`;
      this.logger.log(`Discovering OIDC configuration: ${wellKnownUrl}`);

      const response = await fetch(wellKnownUrl, {
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'terminology-api/1.0.0'
        }
      });

      if (!response.ok) {
        throw new Error(`OIDC discovery failed: ${response.status} ${response.statusText}`);
      }

      const discovery = await response.json() as OIDCDiscoveryDocument;
      
      // Validate required fields
      if (!discovery.issuer || !discovery.jwks_uri) {
        throw new Error('Invalid OIDC discovery document: missing required fields');
      }

      // Cache the discovery document
      this.discoveryCache.set(cacheKey, {
        data: discovery,
        expires: Date.now() + this.CACHE_TTL
      });

      this.logger.log(`OIDC discovery successful for ${issuerUrl}`);
      return discovery;
    } catch (error) {
      this.logger.error(`OIDC discovery failed for ${issuerUrl}:`, error);
      throw error;
    }
  }

  /**
   * Fetch and cache JWKS from the JWKS URI
   */
  async getJWKS(jwksUri: string): Promise<JWKS> {
    const cacheKey = jwksUri;
    const cached = this.jwksCache.get(cacheKey);
    
    if (cached && cached.expires > Date.now()) {
      this.logger.debug(`Using cached JWKS for ${jwksUri}`);
      return cached.data;
    }

    try {
      this.logger.log(`Fetching JWKS: ${jwksUri}`);

      const response = await fetch(jwksUri, {
        headers: {
          'Accept': 'application/json',
          'User-Agent': 'terminology-api/1.0.0'
        }
      });

      if (!response.ok) {
        throw new Error(`JWKS fetch failed: ${response.status} ${response.statusText}`);
      }

      const jwks = await response.json() as JWKS;
      
      // Validate JWKS structure
      if (!jwks.keys || !Array.isArray(jwks.keys)) {
        throw new Error('Invalid JWKS: missing or invalid keys array');
      }

      // Cache the JWKS
      this.jwksCache.set(cacheKey, {
        data: jwks,
        expires: Date.now() + this.CACHE_TTL
      });

      this.logger.log(`JWKS fetched successfully: ${jwks.keys.length} keys`);
      return jwks;
    } catch (error) {
      this.logger.error(`JWKS fetch failed for ${jwksUri}:`, error);
      throw error;
    }
  }

  /**
   * Find a JWK by key ID
   */
  findJWKByKid(jwks: JWKS, kid: string): JWK | undefined {
    return jwks.keys.find(key => key.kid === kid);
  }

  /**
   * Get OIDC configuration and JWKS for an issuer
   */
  async getOIDCConfigAndJWKS(issuerUrl: string): Promise<{ config: OIDCDiscoveryDocument; jwks: JWKS }> {
    const config = await this.discoverOIDCConfiguration(issuerUrl);
    const jwks = await this.getJWKS(config.jwks_uri);
    
    return { config, jwks };
  }

  /**
   * Clear all caches (useful for testing)
   */
  clearCaches(): void {
    this.discoveryCache.clear();
    this.jwksCache.clear();
    this.logger.log('OIDC caches cleared');
  }

  /**
   * Get cache statistics
   */
  getCacheStats(): { discovery: number; jwks: number } {
    return {
      discovery: this.discoveryCache.size,
      jwks: this.jwksCache.size
    };
  }
}
