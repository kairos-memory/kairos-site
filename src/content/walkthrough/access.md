Let’s follow Ivy’s team from a fresh Kairos deployment to an agent that remembers.

### Admin key setup

After starting Kairos with Docker Compose, an admin creates the first admin token on the host and requests a sign-in link:

```
uv run kairos admin-tokens bootstrap --name first-admin
uv run kairos login
```

The single-use link opens the dashboard for a 12-hour session. On the Dashboard tab, the admin creates an application and its API keys. Each key is shown only once.

### Developer invites

On the Developers tab, the admin invites Ivy and grants her access to the team’s shared graph. Ivy opens the link within 24 hours and claims the invite. Kairos creates her personal work graph and shows her API key and the MCP endpoint.
