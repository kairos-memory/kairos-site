An operator manages applications and their API keys from the dashboard, signed in with an admin token. Create the first admin token and a sign-in link from the `kairos` folder on the host:

```bash
uv run kairos admin-tokens bootstrap --name first-admin
uv run kairos login
```

`bootstrap` writes the token straight to Postgres and saves it in `.env` as `KAIROS_ADMIN_TOKEN` without printing it. `login` prints a single-use link such as `http://localhost:8000/dashboard/#login=…`. Open it within five minutes to start a 12-hour dashboard session.

In the dashboard:

1. On the **Dashboard** tab, choose **Create application**, give it a name, and create it.
2. Select the application and choose **Create API key**.
3. Copy the key now: Kairos shows it only once. Save it in your `.env`:

```bash
KAIROS_API_KEY=YOUR_API_KEY
```

API keys start with `kairos_`. A key can read and write every graph its application owns, so keep it on your backend and enforce your own end users' permissions there.
