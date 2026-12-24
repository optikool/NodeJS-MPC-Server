import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp';
import { z } from 'zod';
import { OrderService } from '../../../services/order.service.ts';


export function registerOrderTools(mcpServer: McpServer) {
    console.log('Registering Order Tools...');

    mcpServer.registerTool(
        'getOrders',
        {
            title: 'Fetch all orders',
            description: 'Retrieve all orders from the json data based on limit',
            inputSchema: {
                limit: z.number().optional()
            },
            outputSchema: {
                orders: z.array(z.object({
                    _id: z.string(),
                    product: z.string(),
                    price: z.string(),
                    customer: z.string(),
                    data: z.string().optional()
                }))
            }
        },
        async ({ limit }) => {
            const orders = await OrderService.getLatestOrders(limit);

            return {
                content: [{ type: 'text', text: JSON.stringify(orders, null, 2) }],
                structuredContent: { orders }
            };
        }
    );

     mcpServer.registerTool(
        'getOrderById',
        {
            title: 'Fetch all orders',
            description: 'Retrieve all orders from the json data based on limit',
            inputSchema: {
                id: z.string()
            },
            outputSchema: {
                orders: z.object({
                    _id: z.string(),
                    product: z.string(),
                    price: z.string(),
                    customer: z.string(),
                    data: z.string().optional()
                })
            }
        },
        async ({ id }) => {
            const order = await OrderService.getOrderById(id);

            return {
                content: [{ type: 'text', text: JSON.stringify(order, null, 2) }],
                structuredContent: { order }
            };
        }
    );

    mcpServer.registerTool(
        'getOrdersWithCustomerDetails',
        {
            title: 'Fetch all orders with customer details',
            description: 'Retrieve all orders with customer details from the json data based on limit',
            inputSchema: {
                limit: z.number().optional()
            },
            outputSchema: {
                orders: z.array(z.object({
                    _id: z.string(),
                    product: z.string(),
                    price: z.string(),
                    customer: z.string(),
                    data: z.string().optional()
                }))
            }
        },
        async ({ limit }) => {
            console.log('Fetch order with customer details')
            const orders = await OrderService.getLatestOrdersWithCustomerDetails(limit);

            return {
                content: [{ type: 'text', text: JSON.stringify(orders, null, 2) }],
                structuredContent: { orders }
            };
        }
    )
}