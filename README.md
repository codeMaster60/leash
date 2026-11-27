# Leash

**Claude plans. Leash decides.** Spend policy that works inside your team's AI.

Employees plan trips and purchases in their own Claude. Before anything is booked, Claude reads the company's spend policy from Leash and submits the plan. Leash checks every item with fixed rules. Requests within policy are auto-approved. Anything over policy goes to a manager, who can edit the amounts and approve or reject in the Leash app. The employee's Claude can check the status later and spends only up to what was approved.

Leash has **no AI inside** and no AI API keys. The customer's own Claude does the planning, and Leash stores the policy, applies the rules, handles approvals and keeps the record.

## Connect to Claude

1. In Claude, open **Settings → Connectors → Add custom connector**.
2. Name it `Leash` and paste: `https://<your-app>.vercel.app/api/mcp`
3. In a chat, switch Leash on from the tools menu and ask, for example:
   *"I'm Sai from Product. Plan my client visit to Mumbai next Tuesday and Wednesday from Hyderabad, and submit it to Leash."*

## MCP tools

| Tool | What it does |
|---|---|
| `get_spend_policy` | Returns the live company policy so Claude plans within it |
| `submit_spend_request` | Creates a request; Leash auto-approves it or routes it to a manager |
| `check_request_status` | Returns the status, approved amounts and manager note |
| `list_my_requests` | Lists recent requests |

## Stack

Next.js on Vercel, Postgres (Neon). The MCP server is a stateless Streamable HTTP endpoint at `/api/mcp`. Tables are created automatically on first request. Locally, with no `DATABASE_URL`, it uses an in-memory PGlite database.

```bash
npm install
npm run dev
```
