# Mailcandor MCP server

Lets Claude, Cursor and other MCP clients send email, check delivery, manage domains and read received email through [Mailcandor](https://mailcandor.com).

## Claude Code

```bash
claude mcp add mailcandor -e MAILCANDOR_API_KEY=mc_live_... -- npx -y mailcandor-mcp
```

## Claude Desktop, Cursor and others

```json
{
  "mcpServers": {
    "mailcandor": {
      "command": "npx",
      "args": ["-y", "mailcandor-mcp"],
      "env": { "MAILCANDOR_API_KEY": "mc_live_..." }
    }
  }
}
```

Use a **sending** key locked to one domain if the assistant only needs to send.

## Tools

`send_email` (incl. `scheduled_at`), `check_email`, `list_emails`, `get_email`, `cancel_scheduled_email`, `list_domains`, `get_domain`, `add_domain`, `verify_domain`, `list_received_emails`, `get_received_email`, `list_suppressions`.
