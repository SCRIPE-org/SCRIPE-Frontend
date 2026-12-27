// FILE-EXCEPTION: file length
/**
 * Identity Provider Entities — Domain types for SSO provider management.
 *
 * Classes with getters and domain logic.
 *
 * @module identity-providers/domain
 */

// ─── Identity Provider Data ─────────────────────────────────────

/**
 * Domain model representing a Identity Provider Data structure.
 * Bundles read-only attributes, computed properties, and copy builders for safe mutation state transfers.
 */
export interface IdentityProviderData {
  id: string;
  name: string;
  slug: string;
  protocol: string;
  tenantId: string | null;
  authority: string | null;
  authorizationEndpoint: string | null;
  tokenEndpoint: string | null;
  userInformationEndpoint: string | null;
  clientId: string | null;
  hasClientSecret: boolean;
  scopes: string | null;
  redirectUri: string | null;
  samlIdpEntityId: string | null;
  samlSsoUrl: string | null;
  samlCertificate: string | null;
  claimMappingJson: string | null;
  enabledForOperationalUsers: boolean;
  enabledForCustomerAccounts: boolean;
  iconUrl: string | null;
  buttonColor: string | null;
  buttonLabel: string | null;
  displayOrder: number;
  isActive: boolean;
  trustIdpMfa: boolean;
  rowVersion: string | null;
  createdAt: string;
  modifiedAt: string | null;
}

/**
 * Identity Provider Entity
 */
export class IdentityProvider {
  constructor(private readonly data: IdentityProviderData) {}

  get id(): string {
    return this.data.id;
  }
  get name(): string {
    return this.data.name;
  }
  get slug(): string {
    return this.data.slug;
  }
  get protocol(): string {
    return this.data.protocol;
  }
  get tenantId(): string | null {
    return this.data.tenantId;
  }
  get authority(): string | null {
    return this.data.authority;
  }
  get authorizationEndpoint(): string | null {
    return this.data.authorizationEndpoint;
  }
  get tokenEndpoint(): string | null {
    return this.data.tokenEndpoint;
  }
  get userInformationEndpoint(): string | null {
    return this.data.userInformationEndpoint;
  }
  get clientId(): string | null {
    return this.data.clientId;
  }
  get hasClientSecret(): boolean {
    return this.data.hasClientSecret;
  }
  get scopes(): string | null {
    return this.data.scopes;
  }
  get redirectUri(): string | null {
    return this.data.redirectUri;
  }
  get samlIdpEntityId(): string | null {
    return this.data.samlIdpEntityId;
  }
  get samlSsoUrl(): string | null {
    return this.data.samlSsoUrl;
  }
  get samlCertificate(): string | null {
    return this.data.samlCertificate;
  }
  get claimMappingJson(): string | null {
    return this.data.claimMappingJson;
  }
  get enabledForOperationalUsers(): boolean {
    return this.data.enabledForOperationalUsers;
  }
  get enabledForCustomerAccounts(): boolean {
    return this.data.enabledForCustomerAccounts;
  }
  get iconUrl(): string | null {
    return this.data.iconUrl;
  }
  get buttonColor(): string | null {
    return this.data.buttonColor;
  }
  get buttonLabel(): string | null {
    return this.data.buttonLabel;
  }
  get displayOrder(): number {
    return this.data.displayOrder;
  }
  get isActive(): boolean {
    return this.data.isActive;
  }
  get trustIdpMfa(): boolean {
    return this.data.trustIdpMfa;
  }
  get rowVersion(): string | null {
    return this.data.rowVersion;
  }
  get createdAt(): string {
    return this.data.createdAt;
  }
  get modifiedAt(): string | null {
    return this.data.modifiedAt;
  }

  // ===== Domain Logic =====

  /** Protocol display label */
  get protocolLabel(): string {
    switch (this.protocol) {
      case "oidc":
        return "OpenID Connect";
      case "oauth2":
        return "OAuth 2.0";
      case "saml":
        return "SAML";
      default:
        return this.protocol.toUpperCase();
    }
  }

  /** Scope description */
  get scopeLabel(): string {
    const scopes: string[] = [];
    if (this.enabledForOperationalUsers) scopes.push("User");
    if (this.enabledForCustomerAccounts) scopes.push("User");
    return scopes.length > 0 ? scopes.join(" & ") : "None";
  }

  /** Whether this is a system-wide (built-in) provider */
  get isSystemWide(): boolean {
    return this.tenantId === null;
  }

  copyWith(updates: Partial<IdentityProviderData>): IdentityProvider {
    return new IdentityProvider({
      ...this.data,
      ...updates,
    } as IdentityProviderData);
  }
}

// ─── Identity Provider List Item ────────────────────────────────

/**
 * Domain model representing a Identity Provider List Item Data structure.
 * Bundles read-only attributes, computed properties, and copy builders for safe mutation state transfers.
 */
export interface IdentityProviderListItemData {
  id: string;
  name: string;
  slug: string;
  protocol: string;
  enabledForOperationalUsers: boolean;
  enabledForCustomerAccounts: boolean;
  isActive: boolean;
  trustIdpMfa: boolean;
  displayOrder: number;
  iconUrl: string | null;
  buttonColor: string | null;
  createdAt: string;
}

/**
 * Identity Provider List Item Entity
 */
export class IdentityProviderListItem {
  constructor(private readonly data: IdentityProviderListItemData) {}

  get id(): string {
    return this.data.id;
  }
  get name(): string {
    return this.data.name;
  }
  get slug(): string {
    return this.data.slug;
  }
  get protocol(): string {
    return this.data.protocol;
  }
  get enabledForOperationalUsers(): boolean {
    return this.data.enabledForOperationalUsers;
  }
  get enabledForCustomerAccounts(): boolean {
    return this.data.enabledForCustomerAccounts;
  }
  get isActive(): boolean {
    return this.data.isActive;
  }
  get trustIdpMfa(): boolean {
    return this.data.trustIdpMfa;
  }
  get displayOrder(): number {
    return this.data.displayOrder;
  }
  get iconUrl(): string | null {
    return this.data.iconUrl;
  }
  get buttonColor(): string | null {
    return this.data.buttonColor;
  }
  get createdAt(): string {
    return this.data.createdAt;
  }

  // ===== Domain Logic =====

  get protocolLabel(): string {
    switch (this.protocol) {
      case "oidc":
        return "OpenID Connect";
      case "oauth2":
        return "OAuth 2.0";
      case "saml":
        return "SAML";
      default:
        return this.protocol.toUpperCase();
    }
  }

  get scopeLabel(): string {
    const scopes: string[] = [];
    if (this.enabledForOperationalUsers) scopes.push("User");
    if (this.enabledForCustomerAccounts) scopes.push("User");
    return scopes.length > 0 ? scopes.join(" & ") : "None";
  }

  /** Returns an immutable copy of this list item with the specified fields updated. */
  copyWith(updates: Partial<IdentityProviderListItemData>): IdentityProviderListItem {
    return new IdentityProviderListItem({
      ...this.data,
      ...updates,
    });
  }
}

// ─── Test Connection Result ─────────────────────────────────────

/**
 * Domain model representing a Test Connection Result structure.
 * Bundles read-only attributes, computed properties, and copy builders for safe mutation state transfers.
 */
export class TestConnectionResult {
  constructor(
    public readonly isSuccess: boolean,
    public readonly message: string,
    public readonly discoveredIssuer: string | null,
    public readonly discoveredEndpoints: string[] | null,
  ) {}
}

// ─── List Response ──────────────────────────────────────────────

/**
 * Domain model representing a Identity Provider List Response structure.
 * Bundles read-only attributes, computed properties, and copy builders for safe mutation state transfers.
 */
export interface IdentityProviderListResponse {
  items: IdentityProviderListItem[];
  totalCount: number;
}

// ─── Request Types ──────────────────────────────────────────────

/**
 * Domain model representing a Create Identity Provider Request structure.
 * Bundles read-only attributes, computed properties, and copy builders for safe mutation state transfers.
 */
export interface CreateIdentityProviderRequest {
  name: string;
  slug: string;
  protocol: string;
  authority?: string;
  authorizationEndpoint?: string;
  tokenEndpoint?: string;
  userInformationEndpoint?: string;
  clientId?: string;
  clientSecret?: string;
  scopes?: string;
  redirectUri?: string;
  samlIdpEntityId?: string;
  samlSsoUrl?: string;
  samlCertificate?: string;
  claimMappingJson?: string;
  enabledForOperationalUsers: boolean;
  enabledForCustomerAccounts: boolean;
  iconUrl?: string;
  buttonColor?: string;
  buttonLabel?: string;
  displayOrder?: number;
  isActive?: boolean;
  trustIdpMfa?: boolean;
}

/**
 * Domain model representing a Update Identity Provider Request structure.
 * Bundles read-only attributes, computed properties, and copy builders for safe mutation state transfers.
 */
export interface UpdateIdentityProviderRequest {
  name?: string;
  slug?: string;
  protocol?: string;
  authority?: string;
  authorizationEndpoint?: string;
  tokenEndpoint?: string;
  userInformationEndpoint?: string;
  clientId?: string;
  clientSecret?: string;
  scopes?: string;
  redirectUri?: string;
  samlIdpEntityId?: string;
  samlSsoUrl?: string;
  samlCertificate?: string;
  claimMappingJson?: string;
  enabledForOperationalUsers?: boolean;
  enabledForCustomerAccounts?: boolean;
  iconUrl?: string;
  buttonColor?: string;
  buttonLabel?: string;
  displayOrder?: number;
  isActive?: boolean;
  trustIdpMfa?: boolean;
  rowVersion?: string | null;
}
