import path from "node:path";
import { VectorStore } from "../vectorStore/vector.store.ts"
import fs from "node:fs";
import { GEMINI } from "../services/gemini.service.ts";
import { randomUUID } from "node:crypto";


const CHUNK_SIZE = process.env.RAG_CHUNK_SIZE ? parseInt(process.env.RAG_CHUNK_SIZE) : 800;
const CHUNK_OVERLAP = process.env.RAG_CHUNK_OVERLAP ? parseInt(process.env.RAG_CHUNK_OVERLAP) : 100;

function chunkText(text: string, chunkSize: number = CHUNK_SIZE, chunkOverlap: number = CHUNK_OVERLAP): string[] {
    const chunks: string[] = [];
    let i = 0;
    let startIndex = 0;

    while (i < text.length) {
        const end = Math.min(text.length, i + chunkSize);
        chunks.push(text.slice(i, end));
        i += CHUNK_SIZE - chunkOverlap;
    }

    return chunks;
}

export async function ingestFolder(folderPath: string) {
    const Store = VectorStore.get();
    console.log(`Using vector store: ${Store?.name || "unknown"}`);
    await Store?.init();

    const files = fs.readdirSync(folderPath);

    for (const file of files) {
        if (!file.endsWith(".md") && !file.endsWith('.txt')) {
            continue;
        }

        const filePath = path.join(folderPath, file);
        const rawData = fs.readFileSync(filePath, "utf-8");
        const chunks = chunkText(rawData);

        // fetch embeddings for each chunk and store them in the vector store
        const embeddings = await GEMINI.generateEmbeddings(chunks);

        if (!Array.isArray(embeddings)) {
            throw new Error(`No embeddings generated for ${file}`);
        }

        for (let i = 0; i < chunks.length; i++) {
            const textChunk = chunks[i];
            const embedding = embeddings[i];

            if (textChunk === undefined || embedding === undefined) {
                throw new Error(`Missing chunk or embedding at index ${i} for ${file}`);
            }

            await Store?.upsert({
                id: randomUUID(),
                docId: file,
                chunkIndex: i,
                text: textChunk,
                embedding,
                metadata: {
                    source: filePath,
                },
            });
        }

        console.log(`Ingested ${chunks.length} chunks from ${file}`);
    }
}

if (import.meta.url.includes('ingest')) {
    const folder = process.argv[2];

    if (!folder) {
        console.error("Please provide a folder path as an argument.");
        process.exit(1);
    }

    ingestFolder(folder);
}