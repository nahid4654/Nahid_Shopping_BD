# Nahid Shopping Bd — Master Security Launch Checklist (SEC.1–SEC.3)

## 5-Layer Defense-in-Depth Summary
1. **Edge**: Cloudflare WAF, Origin IP lock, Strict HTTPS (TLS 1.2/1.3), Turnstile (`src/lib/turnstile.ts`), OWASP headers (`next.config.mjs`).
2. **Auth**: Stealth `/admin` gate (`src/middleware.ts`), Invite-Only Gmail Whitelist, 2FA/Passkey, `httpOnly; Secure; SameSite=Lax` cookie (`15m` idle TTL), Brute-force lockout (`5 fails -> 15m lock`).
3. **API**: Server-side `requireAdminApi()` (`401`/`403`), `16 KB` body limit, DTO filtering, sliding-window rate limits, upload MIME/size guard (`<=2MB WebP`, `<=15MB MP4`).
4. **Pay**: Server-side price calculation (`calculateServerOrderTotal`), HMAC webhook signature check (`verifyWebhookSignature`), zero card/PIN storage.
5. **Data**: Private PostgreSQL (close port 5432 publicly), Prisma ORM (no raw SQL concatenation), RLS, `AuditLog` (`12m+` retention), nightly encrypted R2/S3 backup (`3:30 AM`).

## 4 Mandatory Live Security Tests Before Launch
| # | Test | How to Verify | Pass Condition |
|---|---|---|---|
| 1 | Unauthorized Gmail | Open admin path & sign in with a Gmail not in `StaffWhitelist` | `404` or `Access Denied`; no Admin button on storefront |
| 2 | Moderator API Bypass | Logged in as `Moderator`, hit `/api/security/audit` or P&L/CSV export directly | Server returns `403 Forbidden` |
| 3 | Browser Price Tampering | Alter product price `৳1,500 -> ৳1` via DevTools Network & submit checkout | Order saved in DB at real server price `৳1,500` |
| 4 | Secret & Key Scan | Inspect storefront HTML/JS bundle & check no `NEXT_PUBLIC_` private secrets | `0` secrets found |

## Handover Sign-Off
- [ ] All source code in Owner's **Private GitHub** (`.env*` excluded via `.gitignore`)
- [ ] All accounts (`Domain`, `VPS`, `Cloudflare`, `GitHub`, `bKash/Nagad`, `SMS`) under Owner's Gmail with **2FA ON**
- [ ] VPS firewall blocks external port `5432`; only Cloudflare IPs reach HTTP/HTTPS
- [ ] Nightly encrypted backup (`3:30 AM`) verified with a restore test
- [ ] Uptime Monitor + Sentry active; monthly `npm audit` scheduled
- [ ] Temporary developer SSH/FTP/GitHub admin access revoked after handover
