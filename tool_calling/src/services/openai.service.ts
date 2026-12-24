import OpenAI from "openai";
import { WeatherService } from "./weather.service.ts";
import { CustomerService } from "./customer.service.ts";
import type { ResponseInput, ResponseOutputItem, Tool } from "openai/resources/responses/responses.mjs";

class OpenaiService {
  private static instance: OpenaiService;
  private readonly model: string;
  private readonly openAI: OpenAI;

  constructor(model: string = process.env.OPENAI_MODEL || "gpt-4o") {
    const apiKey = process.env.OPENAI_API_KEY;

    if (!apiKey) {
      throw new Error(
        "OPENAI_API_KEY is not set in the environment variables.",
      );
    }
    if (!model) {
      throw new Error("OPENAI_MODEL is not set in the environment variables.");
    }

    this.model = model;
    this.openAI = new OpenAI({ apiKey: apiKey });
  }

  static getInstance(): OpenaiService {
    if (!this.instance) {
      this.instance = new OpenaiService();
    }
    return this.instance;
  }

  async callLLM(contents: string | ResponseInput, tools: Tool[], instructions: string | null) {
    try {
      const response = await this.openAI.responses.create({
        model: this.model,
        input: contents,
        tools,
        instructions
      });
      return response || "No response generated.";
    } catch (error: any) {
      console.error("Error generating response from GeminiProvider:", error);
      throw new Error(`Error generating response: ${error.message}`);
    }
  }

  async generateResponse(prompt: string): Promise<string> {
    try {
      const response = await this.openAI.responses.create({
        model: this.model,
        input: prompt,
      });
      return response.output_text || "No response generated.";
    } catch (error: any) {
      console.error("Error generating response from GeminiProvider:", error);
      throw new Error(`Error generating response: ${error.message}`);
    }
  }

  async generateEmbeddings(data: string | string[], taskType = "RETRIEVAL_QUERY"): Promise<string | (number[] | undefined)[] | undefined> {
    try {
      const response = await this.openAI.embeddings.create({
        model: "text-embedding-3-small",
        input: data,
        encoding_format: "float",
      });

      const embeddings = response.data.map(
        (e) => e.embedding,
      );
      return embeddings || "No embeddings generated.";
    } catch (error: any) {
      console.error("Error generating embeddings from OpenAIProvider:", error);
      throw new Error(`Error generating embeddings: ${error.message}`);
    }
  }

  async generateResponseWithTools(prompt: string): Promise<string> {
    try {
      const getWeatherFn: Tool = {
        type: "function",
        name: "get_current_weather",
        description: "Fetches live weather data from a given location.",
        strict: true,
        parameters: {
          type: "object",
          properties: {
            location: {
              type: "string",
              description: "The city and state, e.g., San Francisco, CA",
            }
          },
          required: ["location"],
          additionalProperties: false,

        },
      }

      const getCustomerFn: Tool = {
        type: "function",
        name: "get_all_customers",
        description: "Fetches all customers from the database.",
        strict: true,
        parameters: {
          type: "object",
          properties: {
            limit: {
              type: ["number", "null"],
              description: "The maximum number of customers to fetch.",
            }
          },
          required: ["limit"],
          additionalProperties: false
        },
      }

      const tools: Tool[] = [
        getWeatherFn, 
        getCustomerFn
      ]

      let input: ResponseInput = [
        {
          role: "user",
          content: prompt
        }
      ];

      let response = await this.callLLM(input, tools, null);

      for(const item of response.output) {
        if (item.type !== "function_call") {
            continue;
        }

        input.push({
            type: "function_call_output",
            call_id: item.call_id,
            output: JSON.stringify(item)
        });

        const { name, arguments: rawArgs, call_id } = item;
        const args = rawArgs ? JSON.parse(rawArgs) : {};

        let result: any;

        switch (name) {
            case "get_current_weather":
                const location = (args as { location: string })?.location;

                if (typeof location !== "string") {
                    throw new Error("Invalid argument for get_current_weather: location must be a string.");
                }

                result = await WeatherService.fetchWeatherData(location);
                break;
            case "get_all_customers":
                const limit = (args as { limit?: number })?.limit;
                result = await CustomerService.getLatestCustomers(limit);
                console.log("Fetched customers:", result);
                break;
                result = await CustomerService.getLatestCustomers(args?.limit);
                console.log("Fetched customers:", result);
                break;
            default:
                throw new Error(`Unknown function call: ${name}`);
        }

        input.push({
            type: "function_call_output",
            call_id,
            output: JSON.stringify(result)
        });
      }

      const instructions = "Respond clearly using the tool output";
      const finalResponse = await this.callLLM(input, tools, instructions);

      return finalResponse.output_text || "No response generated.";
    } catch (error: any) {
      console.error("Error generating response from OpenaiProvider:", error);
      throw new Error(`Error generating response: ${error.message}`);
    }
  }
}

export const OPENAI = OpenaiService.getInstance();