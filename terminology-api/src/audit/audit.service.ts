import { Injectable, Logger } from '@nestjs/common';
import { PrismaService } from '../prisma/prisma.service';

export interface AuditLogEntry {
  id: string;
  timestamp: Date;
  action: string;
  uploader?: string | undefined;
  filename?: string | undefined;
  fileSize?: number | undefined;
  bundleRef?: string | undefined;
  metadata: {
    created?: number;
    updated?: number;
    errors?: number;
    indexed?: number;
    hapiCodeSystemUrl?: string | undefined;
    hapiCodeSystemId?: string | undefined;
    hapiConceptMapUrl?: string | undefined;
    hapiConceptMapId?: string | undefined;
  };
}

export interface AuditLogResponse {
  logs: AuditLogEntry[];
  total: number;
  page: number;
  limit: number;
}

@Injectable()
export class AuditService {
  private readonly logger = new Logger(AuditService.name);

  constructor(private readonly prisma: PrismaService) {}

  /**
   * Get recent audit logs
   */
  async getAuditLogs(
    limit: number = 50,
    offset: number = 0,
    action?: string
  ): Promise<AuditLogResponse> {
    try {
      const where = action ? { action } : {};

      const [logs, total] = await Promise.all([
        this.prisma['ingestLog'].findMany({
          where,
          orderBy: { timestamp: 'desc' },
          take: limit,
          skip: offset,
        }),
        this.prisma['ingestLog'].count({ where }),
      ]);

      const auditLogs: AuditLogEntry[] = logs.map((log: any) => ({
        id: log.id,
        timestamp: log.timestamp,
        action: log.action,
        uploader: log.uploader ?? undefined,
        filename: log.filename ?? undefined,
        fileSize: log.fileSize ?? undefined,
        bundleRef: log.hapiCodeSystemId ?? undefined, // Use HAPI ID as bundle reference
        metadata: {
          created: (log.counts as any)?.created,
          updated: (log.counts as any)?.updated,
          errors: (log.counts as any)?.errors,
          indexed: (log.counts as any)?.indexed,
          hapiCodeSystemUrl: log.hapiCodeSystemUrl ?? undefined,
          hapiCodeSystemId: log.hapiCodeSystemId ?? undefined,
          hapiConceptMapUrl: log.hapiConceptMapUrl ?? undefined,
          hapiConceptMapId: log.hapiConceptMapId ?? undefined,
        },
      }));

      return {
        logs: auditLogs,
        total,
        page: Math.floor(offset / limit) + 1,
        limit,
      };
    } catch (error) {
      this.logger.error('Failed to get audit logs:', error);
      throw error;
    }
  }

  /**
   * Log an action for audit purposes
   */
  async logAction(
    action: string,
    metadata: {
      uploader?: string;
      filename?: string;
      fileSize?: number;
      counts?: any;
      hapiCodeSystemUrl?: string;
      hapiCodeSystemId?: string;
      hapiConceptMapUrl?: string;
      hapiConceptMapId?: string;
      abhaNumber?: string | undefined;
      consentId?: string | undefined;
      scopes?: string | undefined;
    }
  ): Promise<string> {
    try {
      const log = await this.prisma['ingestLog'].create({
        data: {
          action,
          uploader: metadata.uploader ?? null,
          filename: metadata.filename ?? null,
          fileSize: metadata.fileSize ?? null,
          counts: {
            ...metadata.counts || {},
            abhaNumber: metadata.abhaNumber,
            consentId: metadata.consentId,
            scopes: metadata.scopes
          },
          hapiCodeSystemUrl: metadata.hapiCodeSystemUrl ?? null,
          hapiCodeSystemId: metadata.hapiCodeSystemId ?? null,
          hapiConceptMapUrl: metadata.hapiConceptMapUrl ?? null,
          hapiConceptMapId: metadata.hapiConceptMapId ?? null,
        },
      });

      this.logger.log(`Audit log created: ${action} by ${metadata.uploader || 'system'}`);
      return log.id;
    } catch (error) {
      this.logger.error('Failed to create audit log:', error);
      throw error;
    }
  }

  /**
   * Update an existing audit log with additional metadata
   */
  async updateAuditLog(
    logId: string,
    metadata: {
      counts?: any;
      hapiCodeSystemUrl?: string;
      hapiCodeSystemId?: string;
      hapiConceptMapUrl?: string;
      hapiConceptMapId?: string;
    }
  ): Promise<void> {
    try {
      await this.prisma['ingestLog'].update({
        where: { id: logId },
        data: {
          counts: metadata.counts,
          hapiCodeSystemUrl: metadata.hapiCodeSystemUrl ?? null,
          hapiCodeSystemId: metadata.hapiCodeSystemId ?? null,
          hapiConceptMapUrl: metadata.hapiConceptMapUrl ?? null,
          hapiConceptMapId: metadata.hapiConceptMapId ?? null,
        },
      });

      this.logger.log(`Audit log updated: ${logId}`);
    } catch (error) {
      this.logger.error('Failed to update audit log:', error);
      throw error;
    }
  }
}
