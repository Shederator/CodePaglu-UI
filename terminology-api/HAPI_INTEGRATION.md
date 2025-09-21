# HAPI FHIR Integration

This document describes the HAPI FHIR integration implemented in the terminology API.

## Overview

The `HapiService` provides integration with a HAPI FHIR server to create and manage FHIR R4 CodeSystem resources from terminology data.

## Features

- **CodeSystem Generation**: Automatically creates FHIR R4 CodeSystem resources from ingested concepts
- **HAPI Integration**: Posts CodeSystem resources to a HAPI FHIR server
- **Ingest Logging**: Tracks HAPI CodeSystem URLs and IDs in the database
- **Error Handling**: Comprehensive error handling for HAPI server communication

## Configuration

Set the HAPI FHIR server URL in your environment:

```bash
HAPI_FHIR_URL=http://localhost:8080/fhir
```

## Usage

### Automatic Integration

The HAPI integration is automatically triggered during the CSV ingest process:

1. Upload a CSV file via the `/admin/ingest/namaste` endpoint
2. Concepts are parsed and stored in the database
3. A FHIR CodeSystem is automatically generated and posted to HAPI
4. The CodeSystem URL and HAPI ID are stored in the IngestLog

### Manual Testing

You can test the HAPI integration manually using the sample data:

1. Start the Docker services:
   ```bash
   docker-compose up -d
   ```

2. Wait for HAPI FHIR to be ready (check http://localhost:8080/fhir/metadata)

3. Upload the sample CSV:
   ```bash
   curl -X POST http://localhost:4000/admin/ingest/namaste \
     -F "file=@data/namaste_sample.csv"
   ```

4. Check the response for HAPI integration details:
   ```json
   {
     "created": 5,
     "updated": 0,
     "errors": [],
     "indexed": 5,
     "indexErrors": [],
     "hapiCodeSystemUrl": "http://localhost:8080/fhir/CodeSystem/NAMASTE",
     "hapiCodeSystemId": "12345"
   }
   ```

5. Verify the CodeSystem was created in HAPI:
   ```bash
   curl "http://localhost:8080/fhir/CodeSystem?url=http://localhost:8080/fhir/CodeSystem/NAMASTE"
   ```

## CodeSystem Structure

The generated FHIR CodeSystem includes:

- **resourceType**: Always "CodeSystem"
- **url**: `{HAPI_FHIR_URL}/fhir/CodeSystem/NAMASTE`
- **identifier**: System identifier for the CodeSystem
- **version**: "1.0.0"
- **name**: "NAMASTE"
- **title**: "NAMASTE Terminology CodeSystem"
- **status**: "active"
- **content**: "complete"
- **concept**: Array of concepts with code, display, and definition

### Example CodeSystem

```json
{
  "resourceType": "CodeSystem",
  "url": "http://localhost:8080/fhir/CodeSystem/NAMASTE",
  "identifier": [
    {
      "system": "urn:ietf:rfc:3986",
      "value": "http://localhost:8080/fhir/CodeSystem/NAMASTE"
    }
  ],
  "version": "1.0.0",
  "name": "NAMASTE",
  "title": "NAMASTE Terminology CodeSystem",
  "status": "active",
  "experimental": false,
  "date": "2025-09-14T05:14:43.000Z",
  "publisher": "Terminology API",
  "description": "CodeSystem generated from NAMASTE terminology data",
  "caseSensitive": true,
  "content": "complete",
  "count": 5,
  "concept": [
    {
      "code": "NAMASTE001",
      "display": "Namaste Greeting",
      "definition": "Namaste Greeting"
    },
    {
      "code": "NAMASTE002",
      "display": "Namaste with Respect",
      "definition": "Namaste with Respect"
    }
  ]
}
```

## Database Schema

The `IngestLog` table has been extended to track HAPI integration:

```sql
model IngestLog {
  id                 String   @id @default(cuid())
  timestamp          DateTime @default(now())
  counts             Json
  hapiCodeSystemUrl  String?  -- URL of the created CodeSystem
  hapiCodeSystemId   String?  -- HAPI-assigned ID of the CodeSystem
}
```

## Error Handling

The service includes comprehensive error handling:

- **Network Errors**: Connection issues with HAPI server
- **HTTP Errors**: 4xx/5xx responses from HAPI
- **Validation Errors**: Invalid FHIR resources
- **Database Errors**: Issues updating IngestLog

Errors are logged and included in the ingest response without stopping the overall process.

## Testing

Run the HAPI service tests:

```bash
npm test -- --testPathPattern=hapi.service.spec.ts
```

The tests cover:
- CodeSystem generation from concepts
- HAPI server communication (mocked)
- Error handling scenarios
- Edge cases (empty concept lists, custom URLs)

## Troubleshooting

### HAPI Server Not Responding

1. Check if HAPI is running: `curl http://localhost:8080/fhir/metadata`
2. Check Docker logs: `docker logs hapi-fhir`
3. Verify environment variable: `echo $HAPI_FHIR_URL`

### CodeSystem Creation Fails

1. Check HAPI server logs for validation errors
2. Verify the generated CodeSystem structure
3. Ensure the FHIR resource is valid R4

### Database Issues

1. Check if migrations have been applied: `npx prisma migrate status`
2. Verify database connection: `npx prisma studio`
3. Check IngestLog table structure
