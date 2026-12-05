/**
 * Subscription Repository — uses Service + Mapper
 *
 * All API calls go through the Service layer.
 * Repository orchestrates Service + Mapper and returns domain entities.
 */
import type { ISubscriptionRepository } from "../../domain/interfaces/ISubscriptionRepository";
import type {
  Subscription,
  SubscriptionListItem,
  GlobalSubscriptionItem,
  DowngradeImpactReport,
} from "../../domain/entities/Subscription";
import type { ExportParams, ExportFileResult } from "../../domain/entities/SubscriptionExport";
import type {
  ISubscriptionService,
  SubscriptionListQueryParams,
} from "../../domain/interfaces/ISubscriptionService";
import { SubscriptionMapper } from "../mappers/SubscriptionMapper";

/**
 * Repository layer implementing client request queries for subscription.
 * Calls base API service routines and resolves DTO objects mapping to domain entities.
 */
export class SubscriptionRepository implements ISubscriptionRepository {
  constructor(private readonly service: ISubscriptionService) {}

  // ── Queries ──

  async getAll(params?: SubscriptionListQueryParams): Promise<GlobalSubscriptionItem[]> {
    const models = await this.service.getAll(params);
    return models.map(SubscriptionMapper.toGlobalItem);
  }

  async getByTenant(
    tenantId: string,
    params?: SubscriptionListQueryParams,
  ): Promise<SubscriptionListItem[]> {
    const models = await this.service.getByTenant(tenantId, params);
    return models.map(SubscriptionMapper.toListItem);
  }

  async getById(id: string): Promise<Subscription> {
    const model = await this.service.getById(id);
    return SubscriptionMapper.toEntity(model);
  }

  async getCurrentTenantSubscription(): Promise<Subscription | null> {
    const model = await this.service.getCurrentTenantSubscription();
    return model ? SubscriptionMapper.toEntity(model) : null;
  }

  // ── Export ──

  async exportSubscriptions(params: ExportParams): Promise<ExportFileResult> {
    return this.service.exportSubscriptions(params);
  }

  async downloadReceipt(tenantId: string): Promise<ExportFileResult> {
    return this.service.downloadReceipt(tenantId);
  }

  // ── Lifecycle ──

  async assign(
    tenantId: string,
    data: {
      editionId: string;
      type: string;
      endDate?: string;
      expiryBehavior?: string;
      promoCode?: string;
      currency?: string;
      promotionId?: string;
      skipPayment?: boolean;
    },
  ): Promise<string> {
    const result = await this.service.assign(tenantId, data);
    return result.id;
  }

  async change(
    tenantId: string,
    data: {
      editionId: string;
      type: string;
      promoCode?: string;
      currency?: string;
      promotionId?: string;
    },
  ): Promise<void> {
    await this.service.change(tenantId, data);
  }

  async renew(tenantId: string, type: string): Promise<void> {
    await this.service.renew(tenantId, type);
  }

  async convertTrial(tenantId: string, type: string): Promise<void> {
    await this.service.convertTrial(tenantId, type);
  }

  async suspend(
    tenantId: string,
    reason: string,
    useFallback?: boolean,
    refundType?: string,
    customRefundAmount?: number,
  ): Promise<void> {
    await this.service.suspend(tenantId, reason, useFallback, refundType, customRefundAmount);
  }

  async resume(tenantId: string, type?: string): Promise<void> {
    await this.service.resume(tenantId, type);
  }

  async cancel(
    tenantId: string,
    reason?: string,
    useFallback?: boolean,
    refundType?: string,
    customRefundAmount?: number,
  ): Promise<void> {
    await this.service.cancel(tenantId, reason, useFallback, refundType, customRefundAmount);
  }

  async resync(tenantId: string): Promise<void> {
    await this.service.resync(tenantId);
  }

  async revoke(id: string): Promise<void> {
    await this.service.revoke(id);
  }

  async getDowngradeImpact(
    tenantId: string,
    targetEditionId: string,
  ): Promise<DowngradeImpactReport> {
    return this.service.getDowngradeImpact(tenantId, targetEditionId);
  }

  async changeCurrency(tenantId: string, currency: string): Promise<void> {
    await this.service.changeCurrency(tenantId, currency);
  }
}
