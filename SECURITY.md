# Security Policy (`SCRIPE-Frontend`)

> **Proprietary Closed-Source Software:** `SCRIPE-Frontend` is commercial, confidential software governed by [LICENSE](./LICENSE). Do **not** open public GitHub issues, pull requests, or discussions for security vulnerabilities.

## 1. Supported Versions

| Version / Branch                        | Supported | Status                      |
| --------------------------------------- | --------- | --------------------------- |
| `development` (`Vite` / `React 19.3.1`) | Yes       | Active security maintenance |
| Older unmaintained branches             | No        | Not supported               |

---

## 2. Reporting a Vulnerability

Please report all frontend security issues privately:

1. **GitHub Private Security Advisory (Preferred):** <https://github.com/SCRIPE-org/SCRIPE-Frontend/security/advisories/new>
2. **Security Team Email:** `security@scripe.org` (Subject: `[SECURITY] SCRIPE-Frontend — <Summary>`)

Include affected route/module/component, reproduction steps, browser/environment details, and impact assessment (XSS, CSRF, tenant cache bleed, privilege escalation, etc.).

### Response Timeline (CVSS-Driven)

| Milestone                             | SLA                         |
| ------------------------------------- | --------------------------- |
| Initial acknowledgment                | Within **24 hours**         |
| Triage & reproducibility assessment   | Within **72 hours**         |
| Critical (`CVSS >= 9.0`) patch target | Within **7 business days**  |
| High (`CVSS 7.0–8.9`) patch target    | Within **14 business days** |

---

## 3. Frontend Security Controls

- **CSP, XSS & Preview Containment:** Strict Content Security Policy, input sanitization, custom branding CSS containment, and sandboxed preview iframes.
- **Session & Cookie Hygiene:** `HttpOnly` session cookies and fail-closed token refresh without exposing bearer secrets in `localStorage`.
- **PBAC UI Gates Backed by Server Enforcement:** Route-level `PAGE_PERMISSIONS` and `@core/hooks/use-permission` gating aligned with backend authorization.
- **Multi-Plane Context Cache Isolation:** TanStack Query keys explicitly scoped by `useCurrentTenantId()` and session/epoch fencing to prevent cross-tenant or cross-user cache leakage.
- **Zero Client-Side Secrets:** Never store private keys, signing secrets, or admin credentials in `VITE_*` environment variables.
- **Authenticated Exports:** File downloads and exports flow through authenticated API services — never unauthenticated `window.open` URLs.

---

## 4. Verification & Hardening

- Run `scripe arch-check --target frontend` to enforce security and boundary invariants.
- Run `scripe audit frontend` to check npm dependencies for known CVEs.
- Never commit `.env` or `.env.local` files containing environment tokens.
