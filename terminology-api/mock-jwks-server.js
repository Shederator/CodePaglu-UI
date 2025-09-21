// Mock JWKS server for testing ABHA authentication
const http = require('http');
const url = require('url');

// Mock OIDC discovery document
const oidcConfig = {
  issuer: "https://demo.abha.gov.in",
  authorization_endpoint: "https://demo.abha.gov.in/oauth2/authorize",
  token_endpoint: "https://demo.abha.gov.in/oauth2/token",
  jwks_uri: "http://localhost:3001/jwks",
  userinfo_endpoint: "https://demo.abha.gov.in/oauth2/userinfo",
  subject_types_supported: ["public"],
  id_token_signing_alg_values_supported: ["RS256"]
};

// Mock JWKS (matching our test token's kid: "test-key-1")
const jwks = {
  keys: [
    {
      kty: "RSA",
      use: "sig",
      kid: "test-key-1",
      alg: "RS256",
      n: "0vx7agoebGcQSuuPiLJXZptN9nndrQmbXEps2aiAFbWhM78LhWx4cbbfAAtVT86zwu1RK7aPFFxuhDR1L6tSoc_BJECPebWKRXjBZCiFV4n3oknjhMstn64tZ_2W-5JsGY4Hc5n9yBXArwl93lqt7_RN5w6Cf0h4QyQ5v-65YGjQR0_FDW2QvzqY368QQMicAtaSqzs8KJZgnYb9c7d0zgdAZHzu6qMQvRL5hajrn1n91CbOpbISD08qNLyrdkt-bFTWhAI4vMQFh6WeZu0fM4lFd2NcRwr3XPksINHaQ-G_xBniIqbw0Ls1jF44-csFCur-kEgU8awapJzKnqDKgw",
      e: "AQAB"
    }
  ]
};

const server = http.createServer((req, res) => {
  const parsedUrl = url.parse(req.url, true);
  
  // CORS headers
  res.setHeader('Access-Control-Allow-Origin', '*');
  res.setHeader('Access-Control-Allow-Methods', 'GET, POST, OPTIONS');
  res.setHeader('Access-Control-Allow-Headers', 'Content-Type, Authorization');
  res.setHeader('Content-Type', 'application/json');

  if (req.method === 'OPTIONS') {
    res.writeHead(200);
    res.end();
    return;
  }

  if (parsedUrl.pathname === '/.well-known/openid-configuration') {
    console.log('🔍 OIDC Discovery request received');
    res.writeHead(200);
    res.end(JSON.stringify(oidcConfig, null, 2));
  } else if (parsedUrl.pathname === '/jwks') {
    console.log('🔑 JWKS request received');
    res.writeHead(200);
    res.end(JSON.stringify(jwks, null, 2));
  } else {
    res.writeHead(404);
    res.end(JSON.stringify({ error: 'Not found' }));
  }
});

server.listen(3001, () => {
  console.log('🚀 Mock ABHA OIDC server running on http://localhost:3001');
  console.log('📜 OIDC Discovery: http://localhost:3001/.well-known/openid-configuration');
  console.log('🔑 JWKS Endpoint: http://localhost:3001/jwks');
  console.log('🎯 Use this for testing: ABHA_OIDC_URL=http://localhost:3001');
});
