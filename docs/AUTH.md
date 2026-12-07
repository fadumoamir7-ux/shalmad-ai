# Authentication & authorization

Stack: **Next.js App Router** · **MongoDB/Mongoose** · **Argon2id** (`@node-rs/argon2`, legacy bcrypt still verifies) · **HttpOnly session cookies** · **Sonner** toasts on auth pages.

## Roles

| Role | Assigned how | Home |
|------|----------------|------|
| `user` | Default on public registration | `/dashboard` |
| `admin` | `ADMIN_EMAILS` bootstrap, or promote via admin API | `/admin` |

Client-supplied `role` on register/login is rejected. Authorization is always server-side (`requireAdmin`, admin layout).

## Flows

1. **Register** — `POST /api/auth/register` with `{ username, email, password }`.
2. **Login** — `POST /api/auth/login` with `{ email, password }` (same form for all roles).
3. Redirect from verified role: admin → `/admin/dashboard`, user → `/dashboard`.
4. **Logout** — `POST /api/auth/logout` deletes the server session and clears the cookie.
5. **Promote/demote** — `PATCH /api/admin/users/:id/role` `{ "role": "admin" | "user" }` (admin only). Target sessions are invalidated.

## Session security

- Cookie: `shalmad_session` — HttpOnly, SameSite=Lax, Secure in production.
- Token stored as SHA-256 hash only; raw token never in DB.
- Lifetime: `SESSION_TTL_DAYS` (default **7**), enforced with `expiresAt` query on every request.
- Login **rotates** sessions: all prior sessions for the user are deleted, then a new id is issued.
- MongoDB TTL index on `sessions.expiresAt` cleans expired rows.

## CSRF / XSS / injection

- Same-origin checks on auth mutations (`Origin` / `Referer` vs `APP_URL`).
- Passwords never logged; security events go through redacting logger.
- Mongoose parameterized queries (no string-built SQL).
- React escapes UI output by default.

## Migration

```bash
npm run migrate:auth
```

Backfills `username` and rewrites `customer` → `user`.

## Tests

```bash
npm test
```

## Environment

See `.env.example`. Required for auth: `AUTH_SECRET`, `MONGODB_URI`.
