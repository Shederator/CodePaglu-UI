import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface FhirConcept {
  code: string;
  display: string;
}

export interface FhirConceptMap {
  resourceType: 'ConceptMap';
  url: string;
  version?: string;
  name: string;
  status: 'draft' | 'active' | 'retired' | 'unknown';
  sourceUri: string;
  targetUri: string;
  group?: Array<{
    source: string;
    target: string;
    element: Array<{
      code: string;
      display?: string;
      target?: Array<{
        code: string;
        display?: string;
        equivalence: 'relatedto' | 'equivalent' | 'equal' | 'wider' | 'subsumes' | 'narrower' | 'specializes' | 'inexact' | 'unmatched' | 'disjoint';
      }>;
    }>;
  }>;
  id?: string;
}

export interface FhirCodeSystem {
  resourceType: 'CodeSystem';
  url: string;
  version?: string;
  name: string;
  status: 'draft' | 'active' | 'retired' | 'unknown';
  content: 'not-present' | 'example' | 'fragment' | 'complete' | 'supplement';
  count?: number;
  concept?: FhirConcept[];
  id?: string;
}

export interface HapiResponse {
  resourceType: string;
  id: string;
  meta?: {
    versionId?: string;
    lastUpdated?: string;
  };
  [key: string]: any;
}

@Injectable()
export class HapiService {
  private readonly logger = new Logger(HapiService.name);
  private readonly baseUrl: string;

  constructor(private readonly prisma: PrismaService) {
    this.baseUrl = process.env['HAPI_FHIR_URL'] || 'http://localhost:8080/fhir';
    this.logger.log(`HAPI FHIR Base URL: ${this.baseUrl}`);
  }

  /**
   * Build a FHIR R4 ConceptMap from concepts with mappings
   * @param conceptList Array of concepts from the database with mappings
   * @param sourceSystemUrl The source CodeSystem URL
   * @returns FHIR ConceptMap resource
   */
  buildConceptMap(conceptList: any[], sourceSystemUrl?: string): FhirConceptMap {
    const base = (process.env['PUBLIC_BASE_URL'] || 'http://hapi-fhir:8080/fhir').replace(/\/$/, '');
    const conceptMapId = 'NAMASTE-to-ICD-v1';
    const conceptMapUrl = `${base}/ConceptMap/${conceptMapId}`;
    const sourceUrl = sourceSystemUrl || `${base}/CodeSystem/NAMASTE`;
    const targetUrl = 'http://id.who.int/icd/release/11/mms'; // ICD-11 MMS canonical system

    // Filter concepts that have mappings
    const conceptsWithMappings = conceptList.filter(c => c.mappings && Array.isArray(c.mappings) && c.mappings.length > 0);

    if (conceptsWithMappings.length === 0) {
      // Return minimal ConceptMap if no mappings
      return {
        resourceType: 'ConceptMap',
        url: conceptMapUrl,
        version: '1.0.0',
        name: 'NAMASTE_to_ICD',
        status: 'active',
        sourceUri: sourceUrl,
        targetUri: targetUrl,
        group: [],
        id: conceptMapId,
      };
    }

    const elements = conceptsWithMappings.map(concept => ({
      code: concept.code,
      display: concept.display,
      target: concept.mappings.map((mapping: any) => ({
        code: mapping.target || mapping.code,
        display: mapping.display || mapping.target,
        equivalence: (mapping.relationship === 'equivalent' ? 'equivalent' : 
                     mapping.relationship === 'related' ? 'relatedto' :
                     mapping.relationship === 'broader' ? 'wider' :
                     mapping.relationship === 'narrower' ? 'narrower' :
                     'relatedto') as any
      }))
    }));

    return {
      resourceType: 'ConceptMap',
      url: conceptMapUrl,
      version: '1.0.0',
      name: 'NAMASTE_to_ICD',
      status: 'active',
      sourceUri: sourceUrl,
      targetUri: targetUrl,
      group: [{
        source: sourceUrl,
        target: targetUrl,
        element: elements
      }],
      id: conceptMapId,
    };
  }

  /**
   * POST a ConceptMap to the HAPI FHIR server
   * @param conceptMap The FHIR ConceptMap to post
   * @returns The response from HAPI including the assigned ID
   */
  async postConceptMap(conceptMap: FhirConceptMap): Promise<HapiResponse> {
    try {
      this.logger.log(`Posting ConceptMap to HAPI: ${conceptMap.url}`);

      const response = await fetch(`${this.baseUrl}/ConceptMap`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/fhir+json',
          'Accept': 'application/fhir+json'
        },
        body: JSON.stringify(conceptMap)
      });

      if (!response.ok) {
        const errorText = await response.text();
        this.logger.error(`HAPI FHIR ConceptMap POST failed: ${response.status} ${response.statusText}`);
        this.logger.error(`Error details: ${errorText}`);
        throw new Error(`HAPI FHIR ConceptMap POST failed: ${response.status} ${response.statusText} - ${errorText}`);
      }

      const result = await response.json() as HapiResponse;
      this.logger.log(`ConceptMap created: id=${result.id}${result?.meta?.versionId ? ` v=${result.meta.versionId}` : ''}`);
      
      return result;
    } catch (error) {
      this.logger.error('Failed to post ConceptMap to HAPI:', error);
      throw error;
    }
  }

  async putConceptMap(id: string, conceptMap: FhirConceptMap): Promise<HapiResponse> {
    try {
      this.logger.log(`Putting ConceptMap to HAPI with id=${id}: ${conceptMap.url}`);
      this.logger.debug(`ConceptMap payload: ${JSON.stringify(conceptMap)}`);

      const response = await fetch(`${this.baseUrl}/ConceptMap/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/fhir+json',
          'Accept': 'application/fhir+json'
        },
        body: JSON.stringify(conceptMap)
      });

      const responseText = await response.text();
      this.logger.debug(`ConceptMap PUT response (${response.status} ${response.statusText}): ${responseText}`);

      if (!response.ok) {
        this.logger.error(`HAPI FHIR ConceptMap PUT failed: ${response.status} ${response.statusText}`);
        throw new Error(`HAPI FHIR ConceptMap PUT failed: ${response.status} ${response.statusText} - ${responseText}`);
      }

      const result = JSON.parse(responseText) as HapiResponse;
      this.logger.log(`ConceptMap upserted via PUT: id=${result.id}${result?.meta?.versionId ? ` v=${result.meta.versionId}` : ''}`);
      
      return result;
    } catch (error) {
      this.logger.error('Failed to put ConceptMap to HAPI:', error);
      throw error;
    }
  }

  /**
   * Build a FHIR R4 CodeSystem from a list of concepts
   * @param conceptList Array of concepts from the database
   * @param systemUrl The system URL for the CodeSystem
   * @returns FHIR CodeSystem resource
   */
  buildCodeSystemFromConcepts(conceptList: any[], systemUrl?: string): FhirCodeSystem {
    const base = (process.env['PUBLIC_BASE_URL'] || 'http://hapi-fhir:8080/fhir').replace(/\/$/, '');
    const url = systemUrl || `${base}/CodeSystem/NAMASTE`;

    const concept: FhirConcept[] = conceptList.map(c => ({ code: c.code, display: c.display }));

    return {
      resourceType: 'CodeSystem',
      url,
      version: '1.0.0',
      name: 'NAMASTE',
      status: 'active',
      content: 'complete',
      count: concept.length,
      concept,
      id: 'NAMASTE',
    };
  }

  /**
   * POST a CodeSystem to the HAPI FHIR server
   * @param codeSystem The FHIR CodeSystem to post
   * @returns The response from HAPI including the assigned ID
   */
  async postCodeSystem(codeSystem: FhirCodeSystem): Promise<HapiResponse> {
    try {
      this.logger.log(`Posting CodeSystem to HAPI: ${codeSystem.url}`);

      const response = await fetch(`${this.baseUrl}/CodeSystem`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/fhir+json',
          'Accept': 'application/fhir+json'
        },
        body: JSON.stringify(codeSystem)
      });

      if (!response.ok) {
        const errorText = await response.text();
        this.logger.error(`HAPI FHIR POST failed: ${response.status} ${response.statusText}`);
        this.logger.error(`Error details: ${errorText}`);
        throw new Error(`HAPI FHIR POST failed: ${response.status} ${response.statusText} - ${errorText}`);
      }

      const result = await response.json() as HapiResponse;
      this.logger.log(`CodeSystem created: id=${result.id}${result?.meta?.versionId ? ` v=${result.meta.versionId}` : ''}`);
      
      return result;
    } catch (error) {
      this.logger.error('Failed to post CodeSystem to HAPI:', error);
      throw error;
    }
  }

  async putCodeSystem(id: string, codeSystem: FhirCodeSystem): Promise<HapiResponse> {
    try {
      this.logger.log(`Putting CodeSystem to HAPI with id=${id}: ${codeSystem.url}`);

      const response = await fetch(`${this.baseUrl}/CodeSystem/${encodeURIComponent(id)}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/fhir+json',
          'Accept': 'application/fhir+json'
        },
        body: JSON.stringify(codeSystem)
      });

      if (!response.ok) {
        const errorText = await response.text();
        this.logger.error(`HAPI FHIR PUT failed: ${response.status} ${response.statusText}`);
        this.logger.error(`Error details: ${errorText}`);
        throw new Error(`HAPI FHIR PUT failed: ${response.status} ${response.statusText} - ${errorText}`);
      }

      const result = await response.json() as HapiResponse;
      this.logger.log(`CodeSystem upserted via PUT: id=${result.id}${result?.meta?.versionId ? ` v=${result.meta.versionId}` : ''}`);
      
      return result;
    } catch (error) {
      this.logger.error('Failed to put CodeSystem to HAPI:', error);
      throw error;
    }
  }

  /**
   * Get a CodeSystem from HAPI by URL
   * @param url The CodeSystem URL to search for
   * @returns The CodeSystem resource if found
   */
  async getCodeSystemByUrl(url: string): Promise<any> {
    try {
      const searchUrl = `${this.baseUrl}/CodeSystem?url=${encodeURIComponent(url)}`;
      this.logger.log(`Searching for CodeSystem: ${searchUrl}`);

      const response = await fetch(searchUrl, {
        headers: {
          'Accept': 'application/fhir+json'
        }
      });

      if (!response.ok) {
        throw new Error(`HAPI FHIR GET failed: ${response.status} ${response.statusText}`);
      }

      const bundle = await response.json() as any;
      
      if (bundle.total > 0 && bundle.entry && bundle.entry.length > 0) {
        return bundle.entry[0].resource;
      }
      
      return null;
    } catch (error) {
      this.logger.error('Failed to get CodeSystem from HAPI:', error);
      throw error;
    }
  }

  private async waitForCodeSystemUrl(url: string, maxAttempts = 6, delayMs = 5000): Promise<boolean> {
    for (let attempt = 1; attempt <= maxAttempts; attempt++) {
      try {
        const found = await this.getCodeSystemByUrl(url);
        if (found?.id) {
          this.logger.log(`Verified by URL on attempt ${attempt}: id=${found.id}`);
          return true;
        }
      } catch {}
      if (attempt < maxAttempts) {
        await new Promise(r => setTimeout(r, delayMs));
      }
    }
    return false;
  }

  /**
   * Translate a concept using HAPI FHIR's $translate operation
   * @param sourceSystem The source code system URL
   * @param sourceCode The source code to translate
   * @param targetSystem The target code system URL
   * @returns Translation result or null if no translation found
   */
  async translateConcept(sourceSystem: string, sourceCode: string, targetSystem: string): Promise<any> {
    try {
      this.logger.log(`Translating concept: ${sourceCode} from ${sourceSystem} to ${targetSystem}`);

      // Optional ConceptMap URL to scope translation, if provided via env
      // Prefer explicit env var; otherwise, skip to let HAPI search all maps
      const conceptMapUrl = process.env['HAPI_CONCEPTMAP_URL'];
      const publicBaseUrl = (process.env['PUBLIC_BASE_URL'] || this.baseUrl).replace(/\/$/, '');

      // Canonicalize system if a short key like 'namaste' is passed
      let canonicalSystem = sourceSystem;
      if (sourceSystem && !/^[a-z]+:\/\//i.test(sourceSystem)) {
        if (sourceSystem.toLowerCase() === 'namaste') {
          canonicalSystem = `${publicBaseUrl}/CodeSystem/NAMASTE`;
        }
      }

      const parameters: any = {
        resourceType: 'Parameters',
        parameter: [
          { name: 'code', valueCode: sourceCode },
          { name: 'system', valueUri: canonicalSystem },
          // FHIR R4 defines 'target' for desired target code system; include both for compatibility
          { name: 'target', valueUri: targetSystem },
          { name: 'targetSystem', valueUri: targetSystem }
        ]
      };

      if (conceptMapUrl) {
        parameters.parameter.unshift({ name: 'url', valueUri: conceptMapUrl });
      }

      const response = await fetch(`${this.baseUrl}/ConceptMap/$translate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/fhir+json',
          'Accept': 'application/fhir+json'
        },
        body: JSON.stringify(parameters)
      });

      if (response.ok) {
        const result = await response.json();
        this.logger.log(`HAPI $translate response: ${JSON.stringify(result)}`);
        return result;
      }

      this.logger.warn(`HAPI $translate POST failed: ${response.status} ${response.statusText}; trying GET variant`);

      // Fallback: Try GET variant of $translate
      const url = new URL(`${this.baseUrl}/ConceptMap/$translate`);
      const qp = url.searchParams;
      if (conceptMapUrl) qp.set('url', conceptMapUrl);
      qp.set('code', sourceCode);
      qp.set('system', canonicalSystem);
      // Include both 'target' and 'targetsystem'
      qp.set('target', targetSystem);
      qp.set('targetsystem', targetSystem);

      const getResp = await fetch(url.toString(), {
        method: 'GET',
        headers: { 'Accept': 'application/fhir+json' }
      });

      if (!getResp.ok) {
        this.logger.warn(`HAPI $translate GET failed: ${getResp.status} ${getResp.statusText}`);
        return null;
      }

      const getResult = await getResp.json();
      this.logger.log(`HAPI $translate GET response: ${JSON.stringify(getResult)}`);
      return getResult;
    } catch (error) {
      this.logger.error('Failed to translate concept via HAPI:', error);
      return null;
    }
  }

  /**
   * Create a CodeSystem from concepts and save to HAPI
   * @param conceptList Array of concepts from the database
   * @param ingestLogId The ID of the ingest log to update
   * @returns Object containing the CodeSystem URL and HAPI ID
   */
  async createAndSaveCodeSystem(
    conceptList: any[],
    ingestLogId: string
  ): Promise<{ url: string; hapiId: string; metaVersionId?: string; conceptMapUrl?: string; conceptMapId?: string }> {
    // Build the CodeSystem
    const codeSystem = this.buildCodeSystemFromConcepts(conceptList);

    let hapiResponse: HapiResponse = { resourceType: 'CodeSystem', id: 'unknown' } as any;

    // Idempotent PUT using a stable id; on 422 continue
    try {
      hapiResponse = await this.putCodeSystem(codeSystem.id || 'NAMASTE', codeSystem);
      this.logger.log(`Upserted CodeSystem via PUT: id=${hapiResponse.id} concepts=${conceptList.length} v=${hapiResponse?.meta?.versionId ?? 'n/a'}`);
    } catch (error: any) {
      if (String(error?.message || '').includes('422')) {
        this.logger.warn('CodeSystem already exists – continuing ingest');
        try {
          const existing = await this.getCodeSystemByUrl(codeSystem.url);
          if (existing?.id) {
            hapiResponse = { resourceType: 'CodeSystem', id: existing.id, meta: existing.meta };
          }
        } catch {}
      } else {
        throw error;
      }
    }

    let conceptMapUrl: string | undefined;
    let conceptMapId: string | undefined;

    // Create ConceptMap if there are concepts with mappings
    try {
      const conceptMap = this.buildConceptMap(conceptList, codeSystem.url);
      const elementsCount = conceptMap.group && conceptMap.group[0]?.element ? conceptMap.group[0].element.length : 0;
      const hasTargets = !!(conceptMap.group && conceptMap.group[0]?.element?.some(e => (e as any).target && (e as any).target.length > 0));
      if (!elementsCount || !hasTargets) {
        this.logger.warn('Skipping ConceptMap PUT – no mappings produced');
      } else {
        this.logger.log(`ConceptMap will include ${elementsCount} elements`);
        const conceptMapResponse = await this.putConceptMap(conceptMap.id || 'NAMASTE-to-ICD-v1', conceptMap);
        conceptMapUrl = conceptMap.url;
        conceptMapId = conceptMapResponse.id;
        const mappedCount = conceptMap.group && conceptMap.group[0]?.element ? conceptMap.group[0].element.length : 0;
        this.logger.log(`Upserted ConceptMap via PUT: id=${conceptMapResponse.id} mappings=${mappedCount}`);
      }
    } catch (error: any) {
      this.logger.warn(`Failed to create ConceptMap: ${error.message}`);
    }

    // Update the ingest log with HAPI details
    await this.prisma['ingestLog'].update({
      where: { id: ingestLogId },
      data: ({
        hapiCodeSystemUrl: codeSystem.url,
        hapiCodeSystemId: hapiResponse.id,
        ...(conceptMapUrl ? { hapiConceptMapUrl: conceptMapUrl } : {}),
        ...(conceptMapId ? { hapiConceptMapId: conceptMapId } : {}),
      } as any)
    });

    this.logger.log(`IngestLog updated with HAPI details`);

    // Poll for URL verification (search index catch-up)
    if (!(await this.waitForCodeSystemUrl(codeSystem.url))) {
      this.logger.warn(`CodeSystem not discoverable by URL in time: ${codeSystem.url}`);
    }

    const resultObj: { url: string; hapiId: string; metaVersionId?: string; conceptMapUrl?: string; conceptMapId?: string } = {
      url: codeSystem.url,
      hapiId: hapiResponse.id,
    };
    if (hapiResponse?.meta?.versionId) {
      resultObj.metaVersionId = hapiResponse.meta.versionId;
    }
    if (conceptMapUrl && conceptMapId) {
      resultObj.conceptMapUrl = conceptMapUrl;
      resultObj.conceptMapId = conceptMapId;
    }
    return resultObj;
  }
}
