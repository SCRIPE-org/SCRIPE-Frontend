/**
 * OAuth Application Entities — Domain types for OIDC Server app management.
 *
 * Third‑contact applications that authenticate against SCRIPE.
 *
 * @module oauth-apps/domain
 */
// ─── OAuth Application Data ────────────────────────────────────
/**
 * Domain model representing a O Auth App Data structure.
 * Bundles read-only attributes, computed properties, and copy builders for safe mutation state transfers.
 */
export interface OAuthAppData {
  id: string;
  displayName: string;
  protocol: string;
  clientId: string;
  hasClientSecret: boolean;
  clientType: string;
  redirectUrisJson: string;
  postLogoutRedirectUrisJson: string;
  allowedScopes: string;
  allowedGrantTypes: string;
  tenantId: string | null;
  requireConsent: boolean;
  requirePkce: boolean;
  logoUri: string | null;
  samlAcsUrl: string | null;
  samlSpEntityId: string | null;
  samlSpCertificate: string | null;
  description: string | null;
  accessTokenLifetimeMinutes: number;
  refreshTokenLifetimeDays: number;
  isActive: boolean;
  createdAt: string;
  modifiedAt: string | null;
}
/**
 * OAuth Application Entity
 */
export class OAuthApp {
  constructor(private readonly data: OAuthAppData) {}
  get id(): string {
    return this.data.id;
  }
  get displayName(): string {
    return this.data.displayName;
  }
  get protocol(): string {
    return this.data.protocol;
  }
  get clientId(): string {
    return this.data.clientId;
  }
  get hasClientSecret(): boolean {
    return this.data.hasClientSecret;
  }
  get clientType(): string {
    return this.data.clientType;
  }
  get redirectUrisJson(): string {
    return this.data.redirectUrisJson;
  }
  get postLogoutRedirectUrisJson(): string {
    return this.data.postLogoutRedirectUrisJson;
  }
  get allowedScopes(): string {
    return this.data.allowedScopes;
  }
  get allowedGrantTypes(): string {
    return this.data.allowedGrantTypes;
  }
  get tenantId(): string | null {
    return this.data.tenantId;
  }
  get requireConsent(): boolean {
    return this.data.requireConsent;
  }
  get requirePkce(): boolean {
    return this.data.requirePkce;
  }
  get logoUri(): string | null {
    return this.data.logoUri;
  }
  get samlAcsUrl(): string | null {
    return this.data.samlAcsUrl;
  }
  get samlSpEntityId(): string | null {
    return this.data.samlSpEntityId;
  }
  get samlSpCertificate(): string | null {
    return this.data.samlSpCertificate;
  }
  get description(): string | null {
    return this.data.description;
  }
  get accessTokenLifetimeMinutes(): number {
    return this.data.accessTokenLifetimeMinutes;
  }
  get refreshTokenLifetimeDays(): number {
    return this.data.refreshTokenLifetimeDays;
  }
  get isActive(): boolean {
    return this.data.isActive;
  }
  get createdAt(): string {
    return this.data.createdAt;
  }
  get modifiedAt(): string | null {
    return this.data.modifiedAt;
  }
  // ===== Domain Logic =====

  get isConfidential(): boolean {
    return this.clientType === "confidential";
  }
  get isPublic(): boolean {
    return this.clientType === "public";
  }
  get redirectUris(): string[] {
    try {
      return JSON.parse(this.redirectUrisJson);
    } catch {
      return [];
    }
  }
  get postLogoutRedirectUris(): string[] {
    try {
      return JSON.parse(this.postLogoutRedirectUrisJson);
    } catch {
      return [];
    }
  }
  get scopeList(): string[] {
    return this.allowedScopes.split(" ").filter(Boolean);
  }
  get grantTypeList(): string[] {
    return this.allowedGrantTypes.split(" ").filter(Boolean);
  }
  get clientTypeLabel(): string {
    return this.isConfidential ? "Confidential" : "Public";
  }
  copyWith(updates: Partial<OAuthAppData>): OAuthApp {
    return new OAuthApp({
      ...this.data,
      ...updates,
    } as OAuthAppData);
  }
}
// ─── OAuth App List Item ────────────────────────────────────────
/**
 * Domain model representing a O Auth App List Item Data structure.
 * Bundles read-only attributes, computed properties, and copy builders for safe mutation state transfers.
 */
export interface OAuthAppListItemData {
  id: string;
  displayName: string;
  protocol: string;
  clientId: string;
  clientType: string;
  allowedScopes: string;
  allowedGrantTypes: string;
  isActive: boolean;
  requirePkce: boolean;
  logoUri: string | null;
  description: string | null;
  createdAt: string;
}
/**
 * OAuth App List Item Entity
 */
export class OAuthAppListItem {
  constructor(private readonly data: OAuthAppListItemData) {}
  get id(): string {
    return this.data.id;
  }
  get displayName(): string {
    return this.data.displayName;
  }
  get protocol(): string {
    return this.data.protocol;
  }
  get clientId(): string {
    return this.data.clientId;
  }
  get clientType(): string {
    return this.data.clientType;
  }
  get allowedScopes(): string {
    return this.data.allowedScopes;
  }
  get allowedGrantTypes(): string {
    return this.data.allowedGrantTypes;
  }
  get isActive(): boolean {
    return this.data.isActive;
  }
  get requirePkce(): boolean {
    return this.data.requirePkce;
  }
  get logoUri(): string | null {
    return this.data.logoUri;
  }
  get description(): string | null {
    return this.data.description;
  }
  get createdAt(): string {
    return this.data.createdAt;
  }
  // ===== Domain Logic =====
  get isConfidential(): boolean {
    return this.clientType === "confidential";
  }
  get clientTypeLabel(): string {
    return this.isConfidential ? "Confidential" : "Public";
  }
  get scopeCount(): number {
    return this.allowedScopes.split(" ").filter(Boolean).length;
  }
}
/**
 * Domain model representing a Regenerate Secret Result structure.
 * Bundles read-only attributes, computed properties, and copy builders for safe mutation state transfers.
 */
export class RegenerateSecretResult {
  constructor(
    public readonly clientId: string,
    public readonly newClientSecret: string,
  ) {}
}
// ─── Create Response ────────────────────────────────────────────
/**
 * Domain model representing a Create O Auth App Response structure.
 * Bundles read-only attributes, computed properties, and copy builders for safe mutation state transfers.
 */
export class CreateOAuthAppResponse {
  constructor(
    public readonly id: string,
    public readonly clientId: string,
    public readonly clientSecret: string | null,
  ) {}
}
// ─── List Response ──────────────────────────────────────────────
/**
 * Domain model representing a O Auth App List Response structure.
 * Bundles read-only attributes, computed properties, and copy builders for safe mutation state transfers.
 */
export interface OAuthAppListResponse {
  items: OAuthAppListItem[];
  totalCount: number;
}
// ─── Request Types ──────────────────────────────────────────────
/**
 * Domain model representing a Create O Auth App Request structure.
 * Bundles read-only attributes, computed properties, and copy builders for safe mutation state transfers.
 */
export interface CreateOAuthAppRequest {
  displayName: string;
  clientType: string;
  redirectUris: string[];
  protocol?: string;
  postLogoutRedirectUris?: string[];
  allowedScopes?: string;
  allowedGrantTypes?: string;
  requireConsent?: boolean;
  requirePkce?: boolean;
  logoUri?: string;
  samlAcsUrl?: string;
  samlSpEntityId?: string;
  samlSpCertificate?: string;
  description?: string;
  accessTokenLifetimeMinutes?: number;
  refreshTokenLifetimeDays?: number;
}
/**
 * Domain model representing a Update O Auth App Request structure.
 * Bundles read-only attributes, computed properties, and copy builders for safe mutation state transfers.
 */
export interface UpdateOAuthAppRequest {
  displayName?: string;
  protocol?: string;
  redirectUris?: string[];
  postLogoutRedirectUris?: string[];
  allowedScopes?: string;
  allowedGrantTypes?: string;
  requireConsent?: boolean;
  requirePkce?: boolean;
  logoUri?: string;
  samlAcsUrl?: string;
  samlSpEntityId?: string;
  samlSpCertificate?: string;
  description?: string;
  accessTokenLifetimeMinutes?: number;
  refreshTokenLifetimeDays?: number;
}
