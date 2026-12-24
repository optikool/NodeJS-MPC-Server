import { ChromaClient } from "chromadb";
import { randomUUID } from "crypto";

const chroma = new ChromaClient({
    host: process.env.CHROMA_HOST || "http://localhost:8000",
    port: process.env.CHROMA_PORT ? Number(process.env.CHROMA_PORT) : 8000,
    ssl: process.env.CHROMA_SSL === "true",
});

const COLLECTION = process.env.CHROMA_COLLECTION || "rag_documents";

export class VectorStoreChroma {
    private static collection: any;

    static async init() {
        console.log(`Initializing Chroma vector store at ${process.env.CHROMA_HOST}:${process.env.CHROMA_PORT}`);
        console.log(`Using Chroma: ${chroma ? "Yes" : "No"}`);
        this.collection = await chroma.getOrCreateCollection({
            name: COLLECTION,
        });
        console.log(`Chroma collection '${COLLECTION}' initialized.`);
        console.log(`Collection details:`, this.collection);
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

        await this.collection.upsert({
            ids: [id],
            documents: [text],
            embeddings: [embedding],
            metadatas: [{
                docId,
                chunkIndex,
                ...metadata
            }]
        });
    }

    static async search(embedding: number[], topK: number = 4) {
        const res = await this.collection.query({
            query_embeddings: [embedding],
            n_results: topK,
        });
        return res.documents[0].map((doc: string, index: number) => ({
            id: randomUUID(),
            text: doc,
            metadata: res.metadatas[0][index],
            score: res.distances?.[0]?.[index] ?? null,
        }));
    }
};
