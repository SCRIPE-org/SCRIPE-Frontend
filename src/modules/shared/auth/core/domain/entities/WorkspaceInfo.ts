export interface WorkspaceInfoData {
  tenantCode: string;
  tenantName: string;
  logoUrl: string | null;
  isPlatformUser: boolean;
  isActivated: boolean;
  loginUrl: string;
}

export class WorkspaceInfo {
  constructor(private readonly data: WorkspaceInfoData) {}

  get tenantCode() {
    return this.data.tenantCode;
  }
  get tenantName() {
    return this.data.tenantName;
  }
  get logoUrl() {
    return this.data.logoUrl;
  }
  get isPlatformUser() {
    return this.data.isPlatformUser;
  }
  get isActivated() {
    return this.data.isActivated;
  }
  get loginUrl() {
    return this.data.loginUrl;
  }

  get displayName() {
    return this.isPlatformUser ? "Platform User" : this.tenantName;
  }

  copyWith(updates: Partial<WorkspaceInfoData>): WorkspaceInfo {
    return new WorkspaceInfo({ ...this.data, ...updates });
  }
}
