

interface RagChunk {
    id: string;
    text: string;
    metadata: any;
    score: number | null;
}

import { GEMINI } from "../services/gemini.service.ts";
import { VectorStore } from "../vectorStore/vector.store.ts";

export class RagEngine {
    static async buildPrompt(query: string, topK: number = 4) {
        try {
            const Store  = VectorStore.get();
            await Store?.init();
            console.log(`Using vector store: ${Store?.name || "unknown"}`);

            console.log('RAG: Generating embedding for query:', query);
            const embeddings = await GEMINI.generateEmbeddings([query]);

            if (!embeddings) {
                throw new Error('No embedding generated for the query');
            }

            if (embeddings.length !== parseInt(process.env.EMBEDDING_DIMS || '0')) {
                throw new Error('Embedding dimension mismatch for the query');
            }

            if (!Array.isArray(embeddings) || !embeddings[0]) {
                throw new Error("No embedding generated for the query");
            }

            const queryEmbedding = embeddings[0];

            console.log('RAG: Searching for relevant chunks...');
            const results =await Store.search(queryEmbedding, topK);

            if (!results?.length) {
                return {
                    prompt: `No relevant information found for the query: "${query}".`,
                    sources: []
                };
            }

            /* Build context
            SOURCE 1:
            <chunk text>
            META: {...metadata JSON...}
            */
            const context = results.map((r: RagChunk, i: number) => `SOURCE ${i + 1}
            :\n${r.text}\nMETA: ${JSON.stringify(r.metadata)}`).join('\n\n');
            
            const prompt = `You are an assistant that answers questions only using the information
            in the context.
            If the answer is not present, reply: "I don't have information."
            
            Context:
            ${context}
            
            Question: 
            ${query}
            
            Answer:`;

            return { prompt, sources: results };
        } catch (error) {
            console.error('Error building prompt:', error);
            throw error;
        }
    }
}