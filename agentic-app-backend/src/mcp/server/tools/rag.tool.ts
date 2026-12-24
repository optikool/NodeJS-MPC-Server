import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp";
import { z } from "zod";
import { RagEngine } from "../../../rag/ragEngine.ts";


export function registerRagTool(mcpServer: McpServer) {
    console.log('RAG tool registered');

    mcpServer.registerTool(
        'ragSearch',
        {
            title: "rag",
            description: "Retrieve relevant context from a vector store based on a query.",
            inputSchema: {
                query: z.string(),
                topK: z.number().optional(),
            },
            outputSchema: z.object({
                prompt: z.string(),
                sources: z.any(),
            })
        },
        async ({ query, topK }) => {
            console.log('RAG tool invoked with query:', query, 'topK:', topK);

            try {
                const result = await RagEngine.buildPrompt(query, topK);

                return {
                    content: [{ type: 'text', text: result.prompt }],
                    structuredContent: { prompt: result.prompt, sources: result.sources },
                }
            } catch (error: any) {
                console.error('Error in RAG tool:', error);
                return {
                    content: [{ type: 'text', text: 'RAG ERROR: ' + error.message }],
                    structuredContent: { prompt: JSON.stringify(error.message), sources: [] },
                }
            }
        }
    );
}