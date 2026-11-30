# Leads pipeline — shared contract (L1 API, L2 web)

A lead is a potential customer who contacted the store (contact/quote form, WhatsApp, Instagram, a phone call,
a showroom visit) but has not ordered yet. Sales works each lead through a pipeline until it is won or lost.

## Permissions (already seeded) and visibility
- `leads.view`, `leads.create`, `leads.update`, `leads.assign`, `leads.delete`.
- Role `sales`: view, create, update. Role `admin`: all five. `super-admin`: everything (Gate::before).
- Visibility: a user WITH `leads.assign` sees every lead. A user WITHOUT it sees only leads assigned to them or
  unassigned (index filters them; show/update/activities on another user's lead → 403).
- Only users with `leads.assign` may set `assigned_to_id` to someone else. A user without it may set it only to
  themselves (claim an unassigned lead) or to null on their own lead. Otherwise 403.
- Creating a lead with no `assigned_to_id` assigns it to the creator when the creator lacks `leads.assign`.

## Enums
- status (`App\Enums\LeadStatus`): `new`, `contacted`, `qualified`, `quoted`, `won`, `lost` (pipeline order).
- source (`App\Enums\LeadSource`): `contact_form`, `whatsapp`, `instagram`, `phone`, `walk_in`, `referral`, `other`.
- activity type (`App\Enums\LeadActivityType`): `note`, `call`, `whatsapp`, `email`, `meeting`, `status_change`,
  `assignment` (the last two are written by the system only; clients may POST only note/call/whatsapp/email/meeting).

## Endpoints (prefix /api/v1/admin, Sanctum cookie auth, JSON, Laravel resource envelopes)

### Lead resource (`LeadResource`)
```json
{
  "id": 12,
  "name": "Mariam Ali",
  "phone": "+971501234567",
  "email": "mariam@example.com",
  "source": "whatsapp",
  "status": "qualified",
  "interest": "Dining table for 8, oak",
  "estimated_value": { "amount": 450000, "currency": "AED" },
  "next_follow_up_at": "2026-12-02T10:00:00+00:00",
  "is_overdue": true,
  "lost_reason": null,
  "assignee": { "id": 3, "name": "Sara" },
  "form_submission_id": 41,
  "order": { "id": 7, "number": "SH-813434" },
  "activities_count": 4,
  "last_activity_at": "2026-11-30T09:12:00+00:00",
  "created_at": "...",
  "updated_at": "..."
}
```
`estimated_value` is null when not set (amount in fils). `assignee` and `order` may be null. `is_overdue` = status
not won/lost and next_follow_up_at in the past. Show also adds `"activities": [LeadActivity...]` newest first.

### LeadActivity
```json
{ "id": 5, "type": "call", "body": "Asked for a quote", "meta": { "from": "new", "to": "contacted" },
  "staff_name": "Sara", "created_at": "..." }
```
`meta` is null except for status_change ({from,to}) and assignment ({from_name,to_name}).

### Routes
- `GET leads` — paginated 20. Query: `search` (name, phone, email), `status` (one value or comma list),
  `source`, `assignee` (`me`, `unassigned`, or a user id; ids honoured only with leads.assign), `overdue=1`,
  `sort` (`next_follow_up` asc nulls last | `-created_at` default | `-estimated_value`), `page`, `per_page` (max 100).
- `GET leads/summary` — visible leads only:
  `{ "data": { "by_status": { "new": {"count":3,"value":{"amount":0,"currency":"AED"}}, ...all 6 statuses },
     "overdue": 2, "due_today": 1, "won_this_month": {"count":1,"value":{...}} } }`
- `POST leads` — body: name (required, max 120), phone (required unless email, max 30), email (nullable email),
  source (required enum), interest (nullable, max 1000), estimated_value (nullable int fils >= 0),
  next_follow_up_at (nullable date, after_or_equal now - 1 day), assigned_to_id (nullable, user with leads.view).
  201 + LeadResource. Logs nothing.
- `GET leads/{lead}` — LeadResource with activities.
- `PATCH leads/{lead}` — any of the store fields plus `status`, `lost_reason` (required when status=lost, max 500),
  `order_number` (nullable; must exist in orders.number; links `order_id`; allowed only with status=won).
  A status change writes a `status_change` activity; an assignee change writes an `assignment` activity (same
  transaction). 200 + LeadResource with activities.
- `DELETE leads/{lead}` — soft delete, 204.
- `POST leads/{lead}/activities` — {type: note|call|whatsapp|email|meeting, body (required, max 2000),
  next_follow_up_at (nullable date)}; sets `next_follow_up_at` on the lead when given. 201 + LeadActivity.
- `POST form-submissions/{formSubmission}/lead` — creates a lead from the submission (name, email, phone, source
  `contact_form`, interest from the payload message/subject when present), links `form_submission_id`, marks the
  submission handled, assigns per the rules above. 201 + LeadResource. 409 when that submission already has a lead
  (`{"message": ..., "lead_id": n}`).
- `GET lead-assignees` (leads.assign) — `{ "data": [ {"id":3,"name":"Sara"} ] }` users holding leads.view
  (directly or via a role, including super-admin), ordered by name.
