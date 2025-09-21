import { Injectable, Logger } from '@nestjs/common';
import { getEsClient } from './es.client';

export interface IndexResult {
  indexed: number;
  errors: string[];
}

@Injectable()
export class IndexerService {
  private readonly logger = new Logger(IndexerService.name);
  private readonly INDEX_NAME = 'terminology-concepts';

  private async ensureIndexForIndexing(): Promise<void> {
    const esClient = getEsClient();
    const index = this.INDEX_NAME;
    try {
      const exists = await esClient.indices.exists({ index });
      if (!exists) {
        await this.createIndexWithMapping();
        return;
      }
      // Check mapping compatibility for autocomplete subfields; recreate if incompatible
      const mapping = await esClient.indices.getMapping({ index });
      const properties: any = (mapping as any)[index]?.mappings?.properties;
      const hasDisplayAuto = !!properties?.display?.fields?.autocomplete;
      const hasSynonymsAuto = !!properties?.synonyms?.fields?.autocomplete;
      const hasTransAuto = !!properties?.transliteration?.fields?.autocomplete;
      if (!hasDisplayAuto || !hasSynonymsAuto || !hasTransAuto) {
        this.logger.warn(`Index ${index} mapping incompatible; recreating before bulk indexing...`);
        try { await esClient.indices.delete({ index }); } catch {}
        await this.createIndexWithMapping();
      }
    } catch (error: any) {
      this.logger.error(`Failed ensuring index mapping: ${error.message}`);
      throw error;
    }
  }

  private async createIndexWithMapping(): Promise<void> {
    const esClient = getEsClient();
    await esClient.indices.create({
      index: this.INDEX_NAME,
      body: {
        settings: {
          analysis: {
            analyzer: {
              autocomplete_search: {
                type: 'custom',
                tokenizer: 'keyword',
                filter: ['lowercase', 'trim']
              },
              autocomplete_index: {
                type: 'custom',
                tokenizer: 'keyword',
                filter: ['lowercase', 'trim', 'autocomplete_filter']
              }
            },
            filter: {
              autocomplete_filter: {
                type: 'edge_ngram',
                min_gram: 1,
                max_gram: 20
              }
            }
          }
        },
        mappings: {
          properties: {
            system: { type: 'keyword' },
            code: { type: 'keyword' },
            display: {
              type: 'text',
              analyzer: 'standard',
              fields: {
                autocomplete: {
                  type: 'text',
                  analyzer: 'autocomplete_index',
                  search_analyzer: 'autocomplete_search'
                },
                keyword: { type: 'keyword' }
              }
            },
            synonyms: {
              type: 'text',
              analyzer: 'standard',
              fields: {
                autocomplete: {
                  type: 'text',
                  analyzer: 'autocomplete_index',
                  search_analyzer: 'autocomplete_search'
                }
              }
            },
            transliteration: {
              type: 'text',
              analyzer: 'standard',
              fields: {
                autocomplete: {
                  type: 'text',
                  analyzer: 'autocomplete_index',
                  search_analyzer: 'autocomplete_search'
                }
              }
            },
            language: { type: 'keyword' },
            mappings: {
              type: 'nested',
              properties: {
                code: { type: 'keyword' },
                display: { type: 'text' },
                equivalence: { type: 'keyword' }
              }
            },
            sourceRaw: { type: 'object', enabled: false },
            createdAt: { type: 'date' },
            updatedAt: { type: 'date' }
          }
        }
      }
    });
  }

  async indexConcept(concept: any): Promise<IndexResult> {
    const esClient = getEsClient();
    await this.ensureIndexForIndexing();
    
    try {
      const document = this.transformConceptToDocument(concept);
      
      await esClient.index({
        index: this.INDEX_NAME,
        id: `${concept.system}:${concept.code}`,
        body: document
      });

      this.logger.debug(`Indexed concept: ${concept.system}:${concept.code}`);
      
      return {
        indexed: 1,
        errors: []
      };
    } catch (error: any) {
      const errorMsg = `Failed to index concept ${concept.system}:${concept.code}: ${error.message}`;
      this.logger.error(errorMsg);
      
      return {
        indexed: 0,
        errors: [errorMsg]
      };
    }
  }

  async bulkIndexConcepts(concepts: any[]): Promise<IndexResult> {
    if (concepts.length === 0) {
      return { indexed: 0, errors: [] };
    }

    await this.ensureIndexForIndexing();

    const node = process.env['ELASTICSEARCH_URL'] || 'http://localhost:9200';
    const body: any[] = [];
    
    // Prepare bulk index operations
    for (const concept of concepts) {
      const document = this.transformConceptToDocument(concept);
      
      // Index operation metadata
      body.push({
        index: {
          _index: this.INDEX_NAME,
          _id: `${concept.system}:${concept.code}`
        }
      });
      
      // Document data
      body.push(document);
    }

    try {
      // Use direct REST API call instead of client
      const response = await fetch(`${node}/_bulk?refresh=wait_for`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/x-ndjson'
        },
        body: body.map(item => JSON.stringify(item)).join('\n') + '\n'
      });

      if (!response.ok) {
        throw new Error(`Bulk request failed: ${response.statusText}`);
      }

      const result = await response.json() as any;
      
      // Process bulk response
      const errors: string[] = [];
      let indexed = 0;
      
      if (result.items) {
        for (const item of result.items) {
          if (item.index?.error) {
            errors.push(`Failed to index ${item.index._id}: ${JSON.stringify(item.index.error)}`);
          } else if (item.index?.result === 'created' || item.index?.result === 'updated') {
            indexed++;
          }
        }
      }

      this.logger.log(`Bulk indexed ${indexed} concepts, ${errors.length} errors`);
      
      return {
        indexed,
        errors
      };
    } catch (error: any) {
      const errorMsg = `Bulk indexing failed: ${error.message}`;
      this.logger.error(errorMsg);
      
      return {
        indexed: 0,
        errors: [errorMsg]
      };
    }
  }

  async deleteConcept(system: string, code: string): Promise<boolean> {
    const esClient = getEsClient();
    
    try {
      await esClient.delete({
        index: this.INDEX_NAME,
        id: `${system}:${code}`
      });
      
      this.logger.debug(`Deleted concept from index: ${system}:${code}`);
      return true;
    } catch (error: any) {
      this.logger.error(`Failed to delete concept ${system}:${code}: ${error.message}`);
      return false;
    }
  }

  private transformConceptToDocument(concept: any): any {
    return {
      system: concept.system,
      code: concept.code,
      display: concept.display,
      synonyms: concept.synonyms || [],
      language: concept.language || 'en',
      transliteration: concept.transliteration || null,
      mappings: concept.mappings || [],
      sourceRaw: concept.sourceRaw || {},
      createdAt: concept.createdAt,
      updatedAt: concept.updatedAt
    };
  }

  async searchConcepts(query: string, size: number = 10): Promise<any> {
    const esClient = getEsClient();
    
    try {
      const response = await esClient.search({
        index: this.INDEX_NAME,
        query: {
          multi_match: {
            query: query,
            fields: ['display^2', 'synonyms^1.5', 'transliteration', 'mappings.display'],
            type: 'best_fields',
            fuzziness: 'AUTO'
          }
        },
        size: size,
        highlight: {
          fields: {
            display: {},
            synonyms: {},
            transliteration: {}
          }
        }
      });

      return response;
    } catch (error: any) {
      this.logger.error(`Search failed: ${error.message}`);
      throw error;
    }
  }
}
