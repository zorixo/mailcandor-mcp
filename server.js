#!/usr/bin/env node
// Mailcandor MCP server over stdio. Needs MAILCANDOR_API_KEY (MAILCANDOR_BASE_URL optional).
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { StdioServerTransport } from '@modelcontextprotocol/sdk/server/stdio.js';
import { Mailcandor } from 'mailcandor';
import { registerTools } from './tools.js';

const server = new McpServer({ name: 'mailcandor', version: '1.0.0' });
registerTools(server, new Mailcandor(process.env.MAILCANDOR_API_KEY, { baseUrl: process.env.MAILCANDOR_BASE_URL }));
await server.connect(new StdioServerTransport());
