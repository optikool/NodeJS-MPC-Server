import { McpServer } from "@modelcontextprotocol/sdk/server/mcp";
import { registerCustomerTools } from "./tools/cutomer.tool.ts";
import { registerOrderTools } from "./tools/order.tool.ts";
import { registerWeatherTool } from "./tools/weather.tool.ts";
import { registerRagTool } from "./tools/rag.tool.ts";


export function createMcpServer() {
    console.log('Creating MCP Server Instance...');
    const server = new McpServer({
        name: 'agentic-app',
        version: '1.0.0'
    });

    // register tools
    registerCustomerTools(server);
    registerOrderTools(server);
    registerWeatherTool(server)

    // rag tool
    registerRagTool(server);

    return server;
}