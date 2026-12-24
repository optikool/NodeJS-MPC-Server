import type { McpServer } from "@modelcontextprotocol/sdk/server/mcp";
import z from "zod";
import { WeatherService } from "../../../services/weather.service.ts";


export function registerWeatherTool(mcpServer: McpServer) {
    console.log('Registering Weather Tool...');

    mcpServer.registerTool(
        'getWeatherData',
        {
            title: 'Get live weather by city or region',
            description: 'Retrieve live weather data for a specific city or region',
            inputSchema: {
                city: z.string(),
                country: z.string()
            },
            outputSchema: {
                data: z.any()
            }
        },
        async ({ city, country }) => {
            const query = country ? `${city}, ${country}` : city;
            const data = await WeatherService.fetchWeatherData(query);

            return {
                content: [{ type: 'text', text: JSON.stringify(data, null, 2) }],
                structuredContent: { data }
            };
        }
    )
}