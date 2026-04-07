# David Samy
this is a personal website built with react.

## Visitor reports

Create a local `.env` file with:

```bash
DISCORD_WEBHOOK_URL=https://discord.com/api/webhooks/your-webhook-id/your-webhook-token
DISCORD_REPORT_USERNAME=Website Visitor Bot
PORT=3000
```

Run the app with:

```bash
npm run dev
```

The browser sends visit data to `/api/visitor-report`, and the backend forwards it to Discord so the webhook is not exposed in client-side code.
