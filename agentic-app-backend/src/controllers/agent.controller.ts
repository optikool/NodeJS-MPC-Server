import type { Request, Response } from 'express';
import { GEMINI } from '../services/gemini.service.ts';
import { MCPClient } from '../mcp/client/mcp-client.service.ts';
import OllamaService from '../services/ollama.service.ts';

export class AgentController {
    static async chat(req: Request, res: Response): Promise<void> {
        const { message, model } = req.body;

        if (!message) {
            res.status(400).json({ error: "Message is required" });
        }

        const selectedModel = model || 'gemini';

        try {
            const mcp = await MCPClient.init();
            if (selectedModel === 'gemini') {
                const response = await GEMINI.generateResponseWithTools(message, mcp.client);
                res.json({ reply: response });
            }

            if (selectedModel === 'gpt') {
                const tools = await MCPClient.getTools();
            }
        } catch (error) {
            console.error('Invalid model: ', error);
            res.status(500).json({ error: 'Failed to get response from AI model' });
        }
    }

    // async generateResponseWithTools(prompt: string): Promise<string> {
    //     try {
    //         const response = await this.genAI
    //     }
    // }

    static async generateOllamaResponse(req: Request, res: Response): Promise<void> {
        try {
            const messages = req.body.messages;
            const prompt  = messages[0].content;
            // Explicitly use OllamaProvider for this route
            const provider = new OllamaService(
            process.env.OLLAMA_BASE_URL || 'http://localhost:11434', 
            process.env.OLLAMA_MODEL || req.body.model || 'qwen3:14b'
            );

            const response = await provider.generateResponse(prompt);
            res.json({ reply: response });
        } catch (error: any) {
            console.error("Ollama Route Error:", error);
            res.status(500).json({ error: error.message });
        }
    }
}