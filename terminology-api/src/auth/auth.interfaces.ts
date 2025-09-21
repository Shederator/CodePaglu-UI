export interface OIDCDiscoveryDocument {
  issuer: string;
  authorization_endpoint: string;
  token_endpoint: string;
  jwks_uri: string;
  userinfo_endpoint?: string;
  subject_types_supported: string[];
  id_token_signing_alg_values_supported: string[];
}

export interface JWK {
  kty: string;
  use?: string;
  key_ops?: string[];
  alg?: string;
  kid?: string;
  x5u?: string;
  x5c?: string[];
  x5t?: string;
  'x5t#S256'?: string;
  // RSA specific
  n?: string;
  e?: string;
  // EC specific
  crv?: string;
  x?: string;
  y?: string;
  // Symmetric key specific
  k?: string;
}

export interface JWKS {
  keys: JWK[];
}

export interface JWTHeader {
  alg: string;
  typ?: string;
  kid?: string;
}

export interface ABHAClaims {
  iss: string; // Issuer
  sub: string; // Subject (user ID)
  aud: string | string[]; // Audience
  exp: number; // Expiration time
  iat: number; // Issued at
  nbf?: number; // Not before
  jti?: string; // JWT ID
  // ABHA specific claims
  abha_number?: string;
  abha_address?: string;
  name?: string;
  gender?: string;
  date_of_birth?: string;
  scope?: string;
  client_id?: string;
}

export interface AuthenticatedUser {
  sub: string;
  abha_number?: string | undefined;
  abha_address?: string | undefined;
  name?: string | undefined;
  scope?: string | undefined;
  client_id?: string | undefined;
  claims: ABHAClaims;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}
