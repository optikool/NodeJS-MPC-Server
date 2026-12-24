import type { McpServer } from '@modelcontextprotocol/sdk/server/mcp';
import { z } from 'zod';
import { CustomerService } from '../../../services/customer.service.ts';

export function registerCustomerTools(mpcServer: McpServer) {
    console.log('Registering Customer Tools...');

    mpcServer.registerTool(
        'getCustomer',
        {
            title: 'Fetch all cutomers',
            description: 'Retrieve all customer from the json data based on limit',
            inputSchema: {
                limit: z.number().optional()
            },
            outputSchema: {
                customers: z.array(z.object({
                    _id: z.string(),
                    name: z.string(),
                    email: z.string(),
                    joinedAt: z.string()
                }))
            }
        },
        async ({limit}) => {
            console.log('Fetching customers...');
            const customers = await CustomerService.getLatestCustomers(limit);

            return {
                content: [{ type: 'text', text: JSON.stringify(customers, null, 2) }],
                structuredContext: { customers }
            }
        }
    )

    mpcServer.registerTool(
        'getCustomerById',
        {
            title: 'Fetch customer by id',
            description: 'Retrieve customer from the json data based on id',
            inputSchema: {
                id: z.string()
            },
            outputSchema: {
                customer: z.object({
                    _id: z.string(),
                    name: z.string(),
                    email: z.string(),
                    joinedAt: z.string()
                })
            }
        },
        async ({id}) => {
            console.log('Fetching customer...');
            const customer = await CustomerService.getCustomerById(id);

            return {
                content: [{ type: 'text', text: JSON.stringify(customer, null, 2) }],
                structuredContext: { customer }
            }
        }
    )
}