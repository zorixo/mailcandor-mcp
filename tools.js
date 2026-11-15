// The Mailcandor tools an MCP client (Claude, Cursor, ...) can call. Kept apart from server.js
// so tests can register them on an in-memory server with a fake client.
import { z } from 'zod';

const addr = z.union([z.string(), z.array(z.string())]);
const result = ({ data, error }) => error
  ? { isError: true, content: [{ type: 'text', text: `${error.type}: ${error.message}${error.field ? ` (field: ${error.field})` : ''}` }] }
  : { content: [{ type: 'text', text: JSON.stringify(data, null, 2) }] };

export function registerTools(server, mc) {
  const tool = (name, description, inputSchema, run, annotations = {}) =>
    server.registerTool(name, { description, inputSchema, annotations }, async (args) => result(await run(args)));
  const read = { readOnlyHint: true };

  tool('send_email', 'Send an email through Mailcandor. The from address must be on a verified domain. Set scheduled_at ("in 2 hours" or ISO 8601, up to 30 days) to send later.', {
    from: z.string().describe('Sender, e.g. "Acme <hello@acme.com>"'),
    to: addr, subject: z.string(),
    html: z.string().optional(), text: z.string().optional(),
    cc: addr.optional(), bcc: addr.optional(), reply_to: addr.optional(),
    scheduled_at: z.string().optional(),
  }, (a) => mc.emails.send(a), { openWorldHint: true });

  tool('check_email', 'Score an email for spam signs without sending it.', {
    subject: z.string(), html: z.string().optional(), text: z.string().optional(),
  }, (a) => mc.emails.check(a), read);

  tool('list_emails', 'List sent emails, newest first. Filter by status (queued, sent, delivered, bounced, complained, scheduled, canceled, ...).', {
    status: z.string().optional(), limit: z.number().int().min(1).max(100).optional(), after: z.string().optional(),
  }, (a) => mc.emails.list(a), read);

  tool('get_email', 'Get one sent email with its delivery events (delivered, bounced with reason, opened, clicked).', { id: z.string() }, ({ id }) => mc.emails.get(id), read);

  tool('cancel_scheduled_email', 'Cancel an email that is still scheduled.', { id: z.string() }, ({ id }) => mc.emails.cancel(id), { destructiveHint: true });

  tool('list_domains', 'List the team\'s sending domains and their verification status.', {}, () => mc.domains.list(), read);

  tool('get_domain', 'Get a domain with the DNS records it needs and whether each is found.', { id: z.string() }, ({ id }) => mc.domains.get(id), read);

  tool('add_domain', 'Add a sending domain. Returns the DNS records to publish.', {
    name: z.string(), custom_return_path: z.string().optional().describe('Bounce subdomain, default "send"'),
  }, (a) => mc.domains.create(a));

  tool('verify_domain', 'Look up a domain\'s DNS records now and update its status.', { id: z.string() }, ({ id }) => mc.domains.verify(id), { idempotentHint: true });

  tool('list_received_emails', 'List emails received on the team\'s inbound domains.', {
    limit: z.number().int().min(1).max(100).optional(), after: z.string().optional(),
  }, (a) => mc.receiving.list(a), read);

  tool('get_received_email', 'Get a received email: from, to, subject, html, text, headers and attachments.', { id: z.string() }, ({ id }) => mc.receiving.get(id), read);

  tool('list_suppressions', 'List addresses Mailcandor will not send to (bounces, complaints, manual).', {
    limit: z.number().int().min(1).max(100).optional(),
  }, (a) => mc.suppressions.list(a), read);
}
