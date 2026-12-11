Kairos runs in your own environment, locally or in the cloud, with Docker Compose and `uv`. Use this guide for a fresh instance with new Postgres and Neo4j volumes, and run every command from the project root on the Kairos host.

```bash
git clone https://github.com/kairos-memory/kairos.git
cd kairos
cp .env.example .env
```

Set `OPENAI_API_KEY`, `NEO4J_PASSWORD`, and `POSTGRES_PASSWORD` in `.env`. Database passwords may contain only letters, digits, and `- . _ ~`, and Neo4j passwords must be at least eight characters.

For HTTPS, point a hostname at the server and make ports 80 and 443 reachable. Choose a dashboard username and generate a hash for its password:

```bash
docker run --rm -it caddy:2 caddy hash-password
```

In `.env`, set the hostname, username, and bcrypt hash. Keep the single quotes around the hash so Compose treats its `$` characters literally:

```bash
KAIROS_DOMAIN=kairos.example.com
KAIROS_DASHBOARD_USER=operator
KAIROS_DASHBOARD_PASSWORD_HASH='YOUR_BCRYPT_HASH'
```

### Start Kairos

```bash
docker compose --profile https up -d --wait
```

This starts the API, dashboard, databases, MCP server, and Caddy. The dashboard is at `https://<KAIROS_DOMAIN>/dashboard/` and MCP is at `https://<KAIROS_DOMAIN>/mcp`. For data API and SDK calls, use `https://<KAIROS_DOMAIN>` with an application API key.

To try Kairos on one machine over local HTTP instead, use the `mcp` profile. The dashboard is then at `http://localhost:8000/dashboard/` and MCP at `http://localhost:8001/mcp`.

```bash
docker compose --profile mcp up -d --build --wait
```

### Sign in to the dashboard

Create the first admin token and request a sign-in link from the Kairos host:

```bash
uv run kairos admin-tokens bootstrap --name first-admin
uv run kairos login
```

Bootstrap saves `KAIROS_ADMIN_TOKEN` to the host's private `.env`. Open the printed link within five minutes: Kairos redeems the single-use link and starts a 12-hour dashboard session.

### Invite developers

1. Select or create an application on the **Dashboard** tab. To create a team graph, open **Graphs** and choose **Create shared graph**.
2. In **Developers**, choose **Invite developer**, set any initial shared graph grants, and send the invite link. The link expires after 24 hours.
3. The developer opens the link and selects **Claim invite**. Kairos provisions their work graph and shows their API key once, alongside the MCP endpoint.
