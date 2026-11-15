import { test } from 'node:test';
import assert from 'node:assert/strict';
import { McpServer } from '@modelcontextprotocol/sdk/server/mcp.js';
import { Client } from '@modelcontextprotocol/sdk/client/index.js';
import { InMemoryTransport } from '@modelcontextprotocol/sdk/inMemory.js';
import { registerTools } from '../tools.js';

async function connect(mc) {
  const server = new McpServer({ name: 'mailcandor', version: '0' });
  registerTools(server, mc);
  const [a, b] = InMemoryTransport.createLinkedPair();
  const client = new Client({ name: 'test', version: '0' });
  await Promise.all([server.connect(a), client.connect(b)]);
  return client;
}

test('lists the Mailcandor tools with read-only hints', async () => {
  const client = await connect({});
  const { tools } = await client.listTools();
  const names = tools.map((t) => t.name);
  for (const n of ['send_email', 'list_emails', 'get_email', 'cancel_scheduled_email', 'list_domains', 'add_domain', 'verify_domain', 'list_received_emails', 'get_received_email', 'check_email']) assert.ok(names.includes(n), n);
  assert.equal(tools.find((t) => t.name === 'list_emails').annotations.readOnlyHint, true);
});

test('send_email passes arguments through and returns the API result', async () => {
  const sent = [];
  const client = await connect({ emails: { send: async (a) => { sent.push(a); return { data: { id: 'e1', status: 'queued' }, error: null }; } } });
  const res = await client.callTool({ name: 'send_email', arguments: { from: 'a@x.test', to: 'b@y.test', subject: 'Hi', text: 'Hi', scheduled_at: 'in 1 hour' } });
  assert.equal(sent[0].scheduled_at, 'in 1 hour');
  assert.match(res.content[0].text, /"id": "e1"/);
  assert.ok(!res.isError);
});

test('an API error comes back as a tool error with the reason', async () => {
  const client = await connect({ domains: { verify: async () => ({ data: null, error: { type: 'not_found', message: 'No domain', status: 404 } }) } });
  const res = await client.callTool({ name: 'verify_domain', arguments: { id: 'd1' } });
  assert.equal(res.isError, true);
  assert.match(res.content[0].text, /not_found: No domain/);
});
