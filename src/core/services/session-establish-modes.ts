import {
  clearRelayCookies,
  noStoreJson,
  readRelayCookie,
  type RelayPrincipalType,
  type ValidatedRelayContext,
} from "./session-relay-hmac.ts";
import { hasSsoBindingCookie, readSsoBindingNonce } from "./session-relay-sso-binding.ts";

const SAFE_TARGET_ID_RE = /^[A-Za-z0-9_-]{8,128}$/;

/** Supported first-party custom-domain session establish relay modes. */
export type SessionEstablishMode =
  | "sso-handoff"
  | "user-login"
  | "user-2fa"
  | "customer-account-2fa"
  | "magic-link-verify"
  | "phone-otp-verify"
  | "passkey-verify"
  | "workspace-selection"
  | "qr-status"
  | "force-change-password"
  | "customer-account-force-change-password"
  | "change-password"
  | "impersonate"
  | "stop-impersonation"
  | "revoke-other-sessions";

interface StaticModeConfig {
  canonicalPath: string;
  method: "POST";
  defaultPrincipalType: RelayPrincipalType | null;
  requiresRefreshInjection?: boolean;
  forwardAuth?: boolean;
  forwardSudo?: boolean;
}

const STATIC_MODES: Partial<Record<SessionEstablishMode, StaticModeConfig>> = {
  "user-login": {
    canonicalPath: "/api/v1/auth/user/login",
    method: "POST",
    defaultPrincipalType: "user",
  },
  "user-2fa": {
    canonicalPath: "/api/v1/auth/user/2fa/verify",
    method: "POST",
    defaultPrincipalType: "user",
  },
  "customer-account-2fa": {
    canonicalPath: "/api/v1/auth/customer-account/2fa/verify",
    method: "POST",
    defaultPrincipalType: "customer_account",
  },
  "magic-link-verify": {
    canonicalPath: "/api/v1/auth/magic-link/verify",
    method: "POST",
    defaultPrincipalType: "user",
  },
  "phone-otp-verify": {
    canonicalPath: "/api/v1/auth/phone-otp/verify",
    method: "POST",
    defaultPrincipalType: "user",
  },
  "passkey-verify": {
    canonicalPath: "/api/v1/auth/passkeys/authentication/verify",
    method: "POST",
    defaultPrincipalType: "user",
  },
  "workspace-selection": {
    canonicalPath: "/api/v1/auth/oidc/complete-workspace-selection",
    method: "POST",
    defaultPrincipalType: "user",
  },
  "customer-account-force-change-password": {
    canonicalPath: "/api/v1/auth/customer-account/force-change-password",
    method: "POST",
    defaultPrincipalType: "customer_account",
    requiresRefreshInjection: true,
    forwardAuth: true,
  },
  "force-change-password": {
    canonicalPath: "/api/v1/auth/user/force-change-password",
    method: "POST",
    defaultPrincipalType: "user",
    requiresRefreshInjection: true,
    forwardAuth: true,
  },
  "stop-impersonation": {
    canonicalPath: "/api/v1/auth/user/stop-impersonation",
    method: "POST",
    defaultPrincipalType: "user",
    requiresRefreshInjection: true,
    forwardAuth: true,
  },
  "revoke-other-sessions": {
    canonicalPath: "/api/v1/auth/user/sessions/revoke-all",
    method: "POST",
    defaultPrincipalType: "user",
    requiresRefreshInjection: true,
    forwardAuth: true,
    forwardSudo: true,
  },
};

/** Resolved upstream dispatch plan for `/api/auth/session/establish`. */
export interface EstablishDispatchPlan {
  mode: SessionEstablishMode;
  canonicalPath: string;
  method: "POST" | "GET";
  bodyJson: string;
  defaultPrincipalType: RelayPrincipalType | null;
  forwardAuth: boolean;
  forwardSudo: boolean;
  consumeSsoNonce: boolean;
}

function stripEnvelopeKeys(
  payload: Record<string, unknown>,
  extraKeys: readonly string[] = [],
): Record<string, unknown> {
  const clone = { ...payload };
  delete clone.mode;
  delete clone.refreshToken;
  delete clone.RefreshToken;
  for (const key of extraKeys) {
    delete clone[key];
  }
  return clone;
}

function readSafeTargetId(
  payload: Record<string, unknown>,
  keys: readonly string[],
): string | null {
  for (const key of keys) {
    const raw = payload[key];
    if (typeof raw === "string") {
      const trimmed = raw.trim();
      if (SAFE_TARGET_ID_RE.test(trimmed)) {
        return trimmed;
      }
    }
  }
  return null;
}

/**
 * Resolves and strictly validates the allowlisted custom-domain `/api/auth/session/establish`
 * mode, target upstream path, HTTP method, cookie injection, and header forwarding rules.
 */
export function resolveSessionEstablishPlan(
  payload: Record<string, unknown> | null,
  request: Request,
  ctx: ValidatedRelayContext,
): { ok: true; plan: EstablishDispatchPlan } | { ok: false; response: Response } {
  if (!payload) {
    return { ok: false, response: noStoreJson({ error: "invalid_json_body" }, 400) };
  }

  const rawMode = payload.mode;
  if (rawMode !== undefined && typeof rawMode !== "string") {
    return { ok: false, response: noStoreJson({ error: "invalid_establish_mode" }, 400) };
  }

  const mode = (rawMode?.trim() || "sso-handoff") as string;

  if (mode === "sso-handoff") {
    const code = typeof payload.code === "string" ? payload.code.trim() : "";
    const state = typeof payload.state === "string" ? payload.state.trim() : "";
    if (!code || !state) {
      return { ok: false, response: noStoreJson({ error: "missing_handoff_credentials" }, 400) };
    }
    const browserBindingNonce = readSsoBindingNonce(request, ctx.isSecureTransport);
    return {
      ok: true,
      plan: {
        mode: "sso-handoff",
        canonicalPath: "/api/v1/auth/sso/handoff",
        method: "POST",
        bodyJson: JSON.stringify({
          code,
          state,
          ...(browserBindingNonce ? { browserBindingNonce } : {}),
        }),
        defaultPrincipalType: null,
        forwardAuth: false,
        forwardSudo: false,
        consumeSsoNonce: hasSsoBindingCookie(request, ctx.isSecureTransport),
      },
    };
  }

  if (mode === "qr-status") {
    const sessionId = readSafeTargetId(payload, ["sessionId", "id"]);
    if (!sessionId) {
      return { ok: false, response: noStoreJson({ error: "invalid_target_identifier" }, 400) };
    }
    return {
      ok: true,
      plan: {
        mode: "qr-status",
        canonicalPath: `/api/v1/auth/qr-login/session/${sessionId}/status`,
        method: "GET",
        bodyJson: "",
        defaultPrincipalType: "user",
        forwardAuth: false,
        forwardSudo: false,
        consumeSsoNonce: false,
      },
    };
  }

  if (mode === "change-password") {
    const userId = readSafeTargetId(payload, ["userId", "id"]);
    if (!userId) {
      return { ok: false, response: noStoreJson({ error: "invalid_target_identifier" }, 400) };
    }
    const parsedCookie = readRelayCookie(request, ctx.isSecureTransport);
    if (!parsedCookie || parsedCookie.principalType !== "user") {
      const unauthorized = noStoreJson({ error: "missing_refresh_session" }, 401);
      clearRelayCookies(unauthorized, ctx.isSecureTransport);
      return { ok: false, response: unauthorized };
    }
    const cleanBody = stripEnvelopeKeys(payload, ["userId", "id"]);
    cleanBody.refreshToken = parsedCookie.refreshToken;
    return {
      ok: true,
      plan: {
        mode: "change-password",
        canonicalPath: `/api/v1/users/${userId}/change-password`,
        method: "POST",
        bodyJson: JSON.stringify(cleanBody),
        defaultPrincipalType: "user",
        forwardAuth: true,
        forwardSudo: true,
        consumeSsoNonce: false,
      },
    };
  }

  if (mode === "impersonate") {
    const userId = readSafeTargetId(payload, ["userId", "id"]);
    if (!userId) {
      return { ok: false, response: noStoreJson({ error: "invalid_target_identifier" }, 400) };
    }
    return {
      ok: true,
      plan: {
        mode: "impersonate",
        canonicalPath: `/api/v1/auth/user/impersonate/${userId}`,
        method: "POST",
        bodyJson: JSON.stringify({}),
        defaultPrincipalType: "user",
        forwardAuth: true,
        forwardSudo: true,
        consumeSsoNonce: false,
      },
    };
  }

  const staticSpec = Object.prototype.hasOwnProperty.call(STATIC_MODES, mode)
    ? STATIC_MODES[mode as SessionEstablishMode]
    : undefined;
  if (!staticSpec) {
    return { ok: false, response: noStoreJson({ error: "invalid_establish_mode" }, 400) };
  }

  const cleanBody = stripEnvelopeKeys(
    payload,
    mode === "user-2fa" || mode === "customer-account-2fa" ? ["principalType"] : [],
  );

  if (staticSpec.requiresRefreshInjection) {
    const parsedCookie = readRelayCookie(request, ctx.isSecureTransport);
    if (!parsedCookie || parsedCookie.principalType !== staticSpec.defaultPrincipalType) {
      const unauthorized = noStoreJson({ error: "missing_refresh_session" }, 401);
      clearRelayCookies(unauthorized, ctx.isSecureTransport);
      return { ok: false, response: unauthorized };
    }
    cleanBody.refreshToken = parsedCookie.refreshToken;
  }

  return {
    ok: true,
    plan: {
      mode: mode as SessionEstablishMode,
      canonicalPath: staticSpec.canonicalPath,
      method: staticSpec.method,
      bodyJson: JSON.stringify(cleanBody),
      defaultPrincipalType: staticSpec.defaultPrincipalType,
      forwardAuth: Boolean(staticSpec.forwardAuth),
      forwardSudo: Boolean(staticSpec.forwardSudo),
      consumeSsoNonce: false,
    },
  };
}
