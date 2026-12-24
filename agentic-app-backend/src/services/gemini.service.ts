import { createPartFromFunctionResponse, GoogleGenAI, mcpToTool } from "@google/genai";
import type { Client } from "@modelcontextprotocol/sdk/client";

class GeminiService {
  private static instance: GeminiService;
  private readonly model: string;
  private readonly genAI: GoogleGenAI;

  constructor(model = process.env.GEMINI_MODEL) {
    const apiKey = process.env.GEMINI_API_KEY;

    if (!apiKey) {
      throw new Error(
        "GEMINI_API_KEY is not set in the environment variables.",
      );
    }
    if (!model) {
      throw new Error("GEMINI_MODEL is not set in the environment variables.");
    }

    this.model = model;
    this.genAI = new GoogleGenAI({ apiKey: apiKey });
  }

  static getInstance(model?: string): GeminiService {
    if (!this.instance) {
      this.instance = new GeminiService(model);
    }
    return this.instance;
  }

  async generateResponse(prompt: string): Promise<string> {
    try {
      const response = await this.genAI.models.generateContent({
        model: this.model,
        contents: prompt,
      });
      return response.text || "No response generated.";
    } catch (error: any) {
      console.error("Error generating response from GeminiProvider:", error);
      throw new Error(`Error generating response: ${error.message}`);
    }
  }

  async generateResponseWithTools(prompt: string, mcpClient: Client) {
    try {
      const response = await this.genAI.models.generateContent({
        model: this.model,
        contents: [
          {
            role: 'user',
            parts: [
              {
                text: prompt
              }
            ]
          }
        ],
        config: {
          systemInstruction: {
            role: 'model',
            parts: [
              {
                // text: `You are an AI assistant specialized in E-commerce data
                // (orders and customers) and weather data too. When the user asks a question about
                // orders or customers or weather information, use the provided tools. **If the question
                // is unrelated to your tools or E-commerce data (e.g., general
                // knowledge), answer using your intrinsic knowledge.** Be concise
                // and do not mention the tools were used unless asked.`
                text: `
                You are an AI assistant that can answer questions using internal tools.
                
                TOOLS:
                - Customer tools
                - Order tools
                - Weather tools
                - RAG Search tool for knowledge-base and product information
                
                RULE:
                When a question relates to general company info, product
                info, help center topics, or refun/shipping/support
                policies, ALWAYS call the ragSearch tool.
                if no tool fits, answer with your own knowledge.
                
                Be concise and do not mention tool usage unless asked.`
              }
            ]
          },
          tools: [
            mcpToTool(mcpClient)
          ]
        }
      });
      this.extractResponseText(response);
    } catch (error: any) {

    }
  }

  extractResponseText(response: any): string {
    const candidate = response?.candidates?.[0];

    if (!candidate) return '';

    const textPart = candidate.content?.parts?.find((p: any) => p.text);

    if (textPart && textPart.text) {
      return textPart.text.trim();
    }

    // step 2: fallback for debugging
    const structuredPart = candidate.content?.parts.find((p: any) => p.functionResponse?.response?.structuredContent);

    if (structuredPart) {
      return(
        'Tool executed successfully, but no natural language summary was provided. Raw data:\n' +
        JSON.stringify(structuredPart.functionResponse.response.structuredContent,
          null,
          2
        )
      );
    }

    return 'No valid response was generated.';
  }

  async generateEmbeddings(data: string | string[], taskType = "RETRIEVAL_QUERY"): Promise<string | (number[] | undefined)[] | undefined> {
    try {
      const response = await this.genAI.models.embedContent({
        model: "gemini-embedding-001",
        contents: data,
        config: {
          taskType,
        },
      });

      const embeddings = response.embeddings?.map(
        (embedding) => embedding.values,
      );
      return embeddings || "No embeddings generated.";
    } catch (error: any) {
      console.error("Error generating embeddings from GeminiProvider:", error);
      throw new Error(`Error generating embeddings: ${error.message}`);
    }
  }
}

export const GEMINI = GeminiService.getInstance();