The Kairos MCP server lets any MCP client, such as Claude Code, Cursor, or VS Code, search and save shared memory, whatever model it uses. It runs next to the API, speaks the Streamable HTTP transport at `/mcp`, and keeps no session state: every tool call carries the developer's own API key, and every call checks that developer's current access with the API.

Start it with the `mcp` profile (see [Self-host](#/guides/self-host)), then add it to the client with the key from a developer invite ([MCP Setup](#/guides/mcp-setup) shows the invite):

```bash
claude mcp add --transport http kairos http://localhost:8001/mcp \
  --header "Authorization: Bearer <your API key>"
```

Any client works the same way: transport Streamable HTTP (or "HTTP"), the endpoint (`http://localhost:8001/mcp` locally, or `https://<KAIROS_DOMAIN>/mcp` behind the HTTPS profile), and the `Authorization` header.

### Server settings

The MCP server reads these environment variables. Compose sets `KAIROS_BASE_URL`, `KAIROS_MCP_HOST`, and `KAIROS_MCP_ALLOWED_HOSTS` for the `mcp` service, and the port's default fits, so a local or HTTPS install needs none of them.

| Variable | Default | Notes |
|---|---|---|
| `KAIROS_BASE_URL` | `http://localhost:8000` | The API it calls. Compose sets `http://api:8000` |
| `KAIROS_MCP_HOST` | `127.0.0.1` | Address to listen on. Compose sets `0.0.0.0` inside the container and publishes only `127.0.0.1:8001` |
| `KAIROS_MCP_PORT` | `8001` | Port to listen on |
| `KAIROS_MCP_ALLOWED_HOSTS` | `127.0.0.1:*,localhost:*`, plus `KAIROS_DOMAIN` under Compose | `Host` header values accepted, comma-separated. Add a hostname here when clients reach MCP by a name other than `KAIROS_DOMAIN` |

Requests from web pages, which carry an `Origin` header, are always refused. A request without a key fails with `Missing API key. Send it as an "Authorization: Bearer <API key>" header.`, and an unknown key, or one not bound to a developer, with `Incorrect API key for this operation.` To read the server's logs: `docker compose logs -f mcp`.
