# n8n-nodes-meridianhub

n8n community nodes for [MeridianHub](https://meridianhub.net), the real estate CRM for agents and brokerages.

- **MeridianHub** (action): create a lead in the Lead Inbox, create a contact, search contacts, schedule a follow-up.
- **MeridianHub Trigger**: start a workflow when a lead arrives, a contact is created, a Capture page inquiry is
  confirmed, or a follow-up is completed.

Nothing in these nodes sends a message, email or text to anyone. Follow-ups are reminders inside MeridianHub.

## Installation

In n8n: **Settings → Community Nodes → Install**, enter `n8n-nodes-meridianhub`.
See the [n8n community nodes guide](https://docs.n8n.io/integrations/community-nodes/installation/).

## Credentials

1. In MeridianHub open **Integrations → Discover → n8n** and create an API key (it starts with `mh_live_`).
2. In n8n create a **MeridianHub API** credential and paste the key. Leave **Base URL** as `https://meridianhub.net`.

The key carries only the scopes shown when you create it (leads, contacts, follow-ups, webhooks). Revoke it in
MeridianHub at any time.

## Operations

| Resource | Operation | API |
| --- | --- | --- |
| Lead | Create | `POST /api/v1/leads` (duplicate-safe; set External ID when the source has one) |
| Contact | Create | `POST /api/v1/contacts` |
| Contact | Search | `GET /api/v1/contacts?q=` |
| Follow-Up | Create | `POST /api/v1/tasks` |

Every write sends an `Idempotency-Key` derived from the execution and item, so a retried execution never creates a
duplicate.

## Trigger security

When the workflow is activated the trigger registers a webhook subscription in MeridianHub and stores its signing
secret in the workflow. Every delivery is checked against the `meridianhub-signature` header
(`t=<unix time>,v1=<HMAC-SHA256 of "t.body">`, 5-minute tolerance); anything else is refused with 401.
Deactivating the workflow deletes the subscription.

## Compatibility

n8n 1.x, Node.js 20+. No runtime dependencies.

## Resources

- [MeridianHub developer docs](https://meridianhub.net/integrations/docs)
- [Support](mailto:support@meridianhub.net)

## License

[MIT](LICENSE)
