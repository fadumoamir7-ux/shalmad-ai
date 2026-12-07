# SHALMAD AI

Next.js App Router SaaS for AI UGC / video / image creation.

## Run locally

```bash
cd shalmad-web
cp .env.example .env.local
npm install
npm run dev
```

Open http://localhost:3000

## Required env (for full functionality)

- `MONGODB_URI`
- `AUTH_SECRET` (32+ chars)
- `OPENROUTER_API_KEY`
- `R2_ACCOUNT_ID`, `R2_ACCESS_KEY_ID`, `R2_SECRET_ACCESS_KEY`, `R2_BUCKET`, `R2_ENDPOINT`

Without these, the app still boots. Features depending on missing services report as unavailable — they never fake success.

## Auth & RBAC

- Register: username + email + password → default **USER** role.
- Login: email + password only (same form for all roles).
- Redirects: USER → `/dashboard`, ADMIN → `/admin/dashboard`.
- Sessions: HttpOnly cookie, **7-day** server TTL (`SESSION_TTL_DAYS`), rotated on login, destroyed on logout.
- Promote/demote: admin UI or `PATCH /api/admin/users/:id/role` (server-side ADMIN check).
- Optional bootstrap: set `ADMIN_EMAILS=you@example.com` (comma-separated).

```bash
npm run migrate:auth   # username backfill + customer→user
npm test               # includes auth/RBAC/session/privilege tests
```

Full details: [docs/AUTH.md](docs/AUTH.md). Env template: [.env.example](.env.example).

## Scripts

- `npm run dev` — development
- `npm run build` — production build
- `npm test` — critical unit tests (auth, RBAC, ownership)
- `npm run migrate:auth` — auth RBAC migration
- `npm run lint` — ESLint

## Notes

- No payment checkout is implemented.
- No seed/demo users or fake generations.
- Never trust a client-supplied role; authorization is always server-side.
