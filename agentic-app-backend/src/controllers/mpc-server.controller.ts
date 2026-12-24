import { StreamableHTTPServerTransport } from "@modelcontextprotocol/sdk/server/streamableHttp";
import type { Request, Response } from "express";
import { randomUUID } from 'node:crypto';
import { createMcpServer } from "../mcp/server/mcpServer.ts";

const mcpServer = createMcpServer();

// Toggle session management on/off
const USE_SESSION = true;

// Store transport per session
const sessionTransports: Record<string, StreamableHTTPServerTransport> = {};

export class McpServerController {
    // helper functions
    private static getSessionTransport(sessionId: string) {
        if(!USE_SESSION) return null;
        return sessionId ? sessionTransports[sessionId] : null;
    }

    private static createTransport() {
        const id = USE_SESSION ? randomUUID() : 'undefined';
        const transport: StreamableHTTPServerTransport = new StreamableHTTPServerTransport({
            sessionIdGenerator: () => id,
            enableJsonResponse: true,
            onsessioninitialized: sessionId => {
                if(USE_SESSION) {
                    sessionTransports[sessionId] = transport;
                }
            },
        });

        // When session closes remove its transport
        if(USE_SESSION) {
            transport.onclose = () => {
                if(transport.sessionId) delete sessionTransports[transport.sessionId];
            }
        }

        return transport;
    }

    static async handlePost(req: Request, res: Response) {
        const sessionId = req.headers['mcp-session-id'] as string;
        let transport = McpServerController.getSessionTransport(sessionId);

        if(!transport || transport === undefined) {
            res.status(400).json({
                jsonrpc: '2.0',
                error: {
                    code: -32000,
                    message: 'Bad Request: No valid session ID provider'
                },
                id: null
            });
            return;
        }

        if(USE_SESSION) {
            // new init request
            if (!transport && isInitializedRequest(req.body)) {
                console.log('Initializing new mcp session');
                transport = McpServerController.createTransport();

                await mcpServer.connect(transport);
            }
        }

        if(!USE_SESSION) {
            // Stateless mode
            transport = McpServerController.createTransport();
            await mcpServer.connect(transport);
        }

        await transport.handleRequest(req, res, req.body);
    }

    static async handleGet(req: Request, res: Response) {
        if(!USE_SESSION) {
            return res.status(400).send('GET not supported in stateless mode');
        }

        const sessionId = req.headers['mcp-session-id'] as string | undefined;
        const transport = McpServerController.getSessionTransport(sessionId);

        if(!transport) {
            return res.status(400).send('Invalid or mission session ID');
        }

        await transport?.handleRequest(req, res);
    }

    // Delete: end session
    static async handleDelete(req:Request, res: Response) {
         if(!USE_SESSION) {
            return res.status(400).send('Stateless mode active. No session to delete');
        }

        const sessionId = req.headers['mcp-session-id'] as string | undefined;
        const transport = McpServerController.getSessionTransport(sessionId);

        if(!transport) {
            return res.status(400).send('Invalid or mission session ID');
        }

        await transport?.handleRequest(req, res);
    }
}

function isInitializedRequest(body: ReadableStream<Uint8Array<ArrayBuffer>> | null) {
    throw new Error("Function not implemented.");
}
