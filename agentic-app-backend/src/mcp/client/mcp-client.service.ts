import { Client } from "@modelcontextprotocol/sdk/client";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/sdk/client/streamableHttp";
import type { Transport } from "@modelcontextprotocol/sdk/shared/transport";


class MCPClientService {
    private static instance: MCPClientService;

    client: Client;
    private tools: any[] = [];
    private initialised = false;

    constructor() {
        this.client = new Client({
            name: 'node-ncp-client',
            version: '1.0.0'
        });
    }

    static getInstance(): MCPClientService {
        if (!this.instance) {
            this.instance = new MCPClientService();
        }
        return this.instance;
    }

    // Connect to the MCP Server
    async init(): Promise<MCPClientService> {
        if (this.initialised) return this;

        // connect to MCP server over HTTP
        const url = `${process.env.SERVER}:${process.env.PORT}/mcp`;
        const transport = new StreamableHTTPClientTransport(new URL(url));

        await this.client.connect(transport as Transport);
        this.initialised = true;
        return this;
    }

    async getTools(): Promise<any[]> {
        // get list of tools
        await this.init();

        if(this.tools.length === 0) {
            const list = await this.client.listTools();
            this.tools = list.tools;
        }

        return this.tools;
    }

    // call a specific tool by name with input arguments.
    async callTool(name: string, args: Record<string, any>) {
        if (!this.initialised) await this.init();
        return await this.client.callTool({
            name,
            arguments: args
        });
    }
}

export const MCPClient = MCPClientService.getInstance();