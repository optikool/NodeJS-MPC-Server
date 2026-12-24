import { Pool } from 'pg';
import pgvector from 'pgvector/pg';

const pool = new Pool({
    connectionString: process.env.POSTGRES_URL,
});

pool.on('connect', async (client) => {
    console.log('Connected to PostgreSQL database');
    await client.query(`CREATE EXTENSION IF NOT EXISTS vector;`);
    await pgvector.registerTypes(client);
});

export class VectorStorePg {
    private static initialized = false;
    private static table = process.env.PGVECOTR_TABLE || 'rag_vectors';
    private static dims = parseInt(process.env.EMBEDDING_DIMS || '3072', 10);

    static async init() {
        if (this.initialized) return;
        this.initialized = true;

        console.log(`Initializing PostgreSQL vector store at ${process.env.POSTGRES_URL}`);

        await pool.query(`CREATE TABLE IF NOT EXISTS ${this.table} (
            id TEXT PRIMARY KEY,
            doc_id TEXT,
            chunk_index INT,
            content TEXT,
            metadata JSONB,
            embedding VECTOR(${this.dims})
        );`);

        console.log('pgvector: Skipping all indexes (3072 dimensions exceed index limits.');
    }

    static async upsert(params: {
        id: string,
        docId: string,
        chunkIndex: number,
        text: string,
        embedding: number[],
        metadata?: any
    }) {
        const { id, docId, chunkIndex, text, embedding, metadata = {} } = params;

        if (embedding.length !== this.dims) {
            throw new Error(`Embedding dimension mismatch: expected ${this.dims}, got ${embedding.length}`);
        }

        await pool.query(
            `INSERT INTO ${this.table} (id, doc_id, chunk_index, content, metadata, embedding)
             VALUES ($1, $2, $3, $4, $5, $6)
             ON CONFLICT (id) DO UPDATE SET
                 content = EXCLUDED.content,
                 metadata = EXCLUDED.metadata,
                 embedding = EXCLUDED.embedding;`,
            [
                id,
                docId,
                chunkIndex,
                text,
                JSON.stringify(metadata),
                pgvector.toSql(embedding) // Convert embedding to SQL-compatible format vector literal
            ]
        );
    };

    static async search(embedding: number[], topK: number = 4) {
        const result = await pool.query(`
            SELECT id, doc_id, chunk_index, content, metadata, embedding <=> $1 AS distance
            FROM ${this.table}
            ORDER BY embedding <=> $1
            LIMIT $2;
        `, [pgvector.toSql(embedding), topK]);
        // embedding <=> $1 is the distance operator for pgvector, and <=> is the operator for nearest neighbor search.

        return result.rows.map(row => ({
            id: row.id,
            text: row.content,
            metadata: {
                docId: row.doc_id,
                chunkIndex: row.chunk_index,
                ...row.metadata
            },
            score: row.distance,
        }));
        // "Cosine / distance logic" lives on the pgvector side, so we just return the distance as-is. The lower the distance, the more similar the vectors are.
    }
}