import { db } from '../database/connection';
import { Document, DocumentStatus } from '../../../shared/types/document.types';

export interface CreateDocumentInput {
  filename: string;
  filepath: string;
  title?: string;
  fileHash: string;
  metadata?: Record<string, unknown>;
}

export interface UpdateDocumentInput {
  totalNotes?: number;
  lastProcessed?: Date;
  status?: DocumentStatus;
  title?: string;
}

export class DocumentModel {
  static async create(input: CreateDocumentInput): Promise<Document> {
    const query = `
      INSERT INTO documents (filename, filepath, title, file_hash, metadata, status)
      VALUES ($1, $2, $3, $4, $5, $6)
      RETURNING *
    `;

    const values = [
      input.filename,
      input.filepath,
      input.title || null,
      input.fileHash,
      input.metadata ? JSON.stringify(input.metadata) : null,
      DocumentStatus.PENDING,
    ];

    const result = await db.query<Document>(query, values);
    return this.mapToDocument(result[0]);
  }

  static async findById(id: string): Promise<Document | null> {
    const query = 'SELECT * FROM documents WHERE id = $1';
    const result = await db.query<Document>(query, [id]);
    return result.length > 0 ? this.mapToDocument(result[0]) : null;
  }

  static async findByHash(fileHash: string): Promise<Document | null> {
    const query = 'SELECT * FROM documents WHERE file_hash = $1';
    const result = await db.query<Document>(query, [fileHash]);
    return result.length > 0 ? this.mapToDocument(result[0]) : null;
  }

  static async findAll(limit = 50, offset = 0): Promise<Document[]> {
    const query = `
      SELECT * FROM documents
      ORDER BY upload_date DESC
      LIMIT $1 OFFSET $2
    `;
    const result = await db.query<Document>(query, [limit, offset]);
    return result.map(this.mapToDocument);
  }

  static async update(id: string, input: UpdateDocumentInput): Promise<Document | null> {
    const fields: string[] = [];
    const values: unknown[] = [];
    let paramCount = 1;

    if (input.totalNotes !== undefined) {
      fields.push(`total_notes = $${paramCount++}`);
      values.push(input.totalNotes);
    }

    if (input.lastProcessed !== undefined) {
      fields.push(`last_processed = $${paramCount++}`);
      values.push(input.lastProcessed);
    }

    if (input.status !== undefined) {
      fields.push(`status = $${paramCount++}`);
      values.push(input.status);
    }

    if (input.title !== undefined) {
      fields.push(`title = $${paramCount++}`);
      values.push(input.title);
    }

    if (fields.length === 0) {
      return this.findById(id);
    }

    values.push(id);
    const query = `
      UPDATE documents
      SET ${fields.join(', ')}
      WHERE id = $${paramCount}
      RETURNING *
    `;

    const result = await db.query<Document>(query, values);
    return result.length > 0 ? this.mapToDocument(result[0]) : null;
  }

  static async delete(id: string): Promise<boolean> {
    const query = 'DELETE FROM documents WHERE id = $1';
    const result = await db.query(query, [id]);
    return (result as unknown as { rowCount: number }).rowCount > 0;
  }

  static async count(): Promise<number> {
    const query = 'SELECT COUNT(*) as count FROM documents';
    const result = await db.query<{ count: string }>(query);
    return parseInt(result[0].count, 10);
  }

  private static mapToDocument(row: any): Document {
    return {
      id: row.id,
      filename: row.filename,
      filepath: row.filepath,
      title: row.title,
      fileHash: row.file_hash,
      totalNotes: row.total_notes,
      uploadDate: row.upload_date,
      lastProcessed: row.last_processed,
      metadata: row.metadata,
      status: row.status as DocumentStatus,
    };
  }
}
