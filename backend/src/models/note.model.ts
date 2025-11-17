import { db } from '../database/connection';
import { Note } from '../../../shared/types/search.types';

export interface CreateNoteInput {
  documentId: string;
  content: string;
  summary: string;
  position: number;
  keywords: string[];
  embedding: number[];
  sourceHeading?: string;
  sourceLineStart?: number;
  sourceLineEnd?: number;
}

export class NoteModel {
  static async create(input: CreateNoteInput): Promise<Note> {
    const query = `
      INSERT INTO notes (
        document_id, content, summary, position, keywords, embedding,
        source_heading, source_line_start, source_line_end
      )
      VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
      RETURNING *
    `;

    const values = [
      input.documentId,
      input.content,
      input.summary,
      input.position,
      input.keywords,
      JSON.stringify(input.embedding),
      input.sourceHeading || null,
      input.sourceLineStart || null,
      input.sourceLineEnd || null,
    ];

    const result = await db.query<Note>(query, values);
    return this.mapToNote(result[0]);
  }

  static async createBatch(inputs: CreateNoteInput[]): Promise<Note[]> {
    if (inputs.length === 0) {
      return [];
    }

    const client = await db.getClient();
    try {
      await client.query('BEGIN');

      const notes: Note[] = [];
      for (const input of inputs) {
        const query = `
          INSERT INTO notes (
            document_id, content, summary, position, keywords, embedding,
            source_heading, source_line_start, source_line_end
          )
          VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9)
          RETURNING *
        `;

        const values = [
          input.documentId,
          input.content,
          input.summary,
          input.position,
          input.keywords,
          JSON.stringify(input.embedding),
          input.sourceHeading || null,
          input.sourceLineStart || null,
          input.sourceLineEnd || null,
        ];

        const result = await client.query(query, values);
        notes.push(this.mapToNote(result.rows[0]));
      }

      await client.query('COMMIT');
      return notes;
    } catch (error) {
      await client.query('ROLLBACK');
      throw error;
    } finally {
      client.release();
    }
  }

  static async findById(id: string): Promise<Note | null> {
    const query = 'SELECT * FROM notes WHERE id = $1';
    const result = await db.query<Note>(query, [id]);
    return result.length > 0 ? this.mapToNote(result[0]) : null;
  }

  static async findByDocumentId(documentId: string): Promise<Note[]> {
    const query = `
      SELECT * FROM notes
      WHERE document_id = $1
      ORDER BY position ASC
    `;
    const result = await db.query<Note>(query, [documentId]);
    return result.map(this.mapToNote);
  }

  static async searchBySimilarity(
    queryEmbedding: number[],
    limit = 20,
    scoreThreshold = 0.0
  ): Promise<Array<Note & { similarity: number }>> {
    const query = `
      SELECT *,
             1 - (embedding <=> $1::vector) as similarity
      FROM notes
      WHERE 1 - (embedding <=> $1::vector) > $2
      ORDER BY embedding <=> $1::vector
      LIMIT $3
    `;

    const result = await db.query<Note & { similarity: number }>(query, [
      JSON.stringify(queryEmbedding),
      scoreThreshold,
      limit,
    ]);

    return result.map((row) => ({
      ...this.mapToNote(row),
      similarity: parseFloat(row.similarity.toString()),
    }));
  }

  static async delete(id: string): Promise<boolean> {
    const query = 'DELETE FROM notes WHERE id = $1';
    const result = await db.query(query, [id]);
    return (result as unknown as { rowCount: number }).rowCount > 0;
  }

  static async deleteByDocumentId(documentId: string): Promise<number> {
    const query = 'DELETE FROM notes WHERE document_id = $1';
    const result = await db.query(query, [documentId]);
    return (result as unknown as { rowCount: number }).rowCount;
  }

  static async count(): Promise<number> {
    const query = 'SELECT COUNT(*) as count FROM notes';
    const result = await db.query<{ count: string }>(query);
    return parseInt(result[0].count, 10);
  }

  private static mapToNote(row: any): Note {
    return {
      id: row.id,
      documentId: row.document_id,
      content: row.content,
      summary: row.summary,
      position: row.position,
      keywords: row.keywords || [],
      sourceHeading: row.source_heading,
      sourceLineStart: row.source_line_start,
      sourceLineEnd: row.source_line_end,
      createdAt: row.created_at,
    };
  }
}
