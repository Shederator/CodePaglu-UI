import { Client } from '@elastic/elasticsearch';
import { Logger } from '@nestjs/common';

const logger = new Logger('ElasticsearchClient');

let esClient: Client | null = null;

export function getEsClient(): Client {
  if (!esClient) {
    const node = process.env['ELASTICSEARCH_URL'] || 'http://localhost:9200';
    
    esClient = new Client({
      node,
      requestTimeout: 30000,
      maxRetries: 3,
      resurrectStrategy: 'ping'
    });

    logger.log(`Elasticsearch client initialized with node: ${node}`);
  }

  return esClient;
}

export async function testConnection(): Promise<boolean> {
  try {
    const client = getEsClient();
    await client.ping();
    logger.log('Elasticsearch connection successful');
    return true;
  } catch (error) {
    logger.error('Elasticsearch connection failed:', error);
    return false;
  }
}
