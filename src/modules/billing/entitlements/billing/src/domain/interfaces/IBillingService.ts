/**
 * Billing Service Interface (API contract)
 *
 * Defines the contract for billing/invoice API operations.
 * Implemented by BillingService in the data layer.
 */
import type { BlobDownloadResult } from "@core/interfaces/api.interface";
import type {
  InvoiceResponseModel,
  InvoiceListResponseModel,
  PaymentTransactionModel,
  CheckoutSessionResponseModel,
  BillingPortalResponseModel,
  BillingDashboardResponseModel,
  PaymentLinkResponseModel,
  CreatePaymentLinkRequestModel,
  PagedResultModel,
} from "../../data/models/BillingModels";

/**
 * Http API network service for i billing.
 * Maps request properties to core endpoint paths and delegates HTTP client fetching calls.
 */
export interface IBillingService {
  // ── Invoice Queries ──
  getInvoices(params: {
    tenantId?: string;
    page: number;
    pageSize: number;
    status?: string;
  }): Promise<PagedResultModel<InvoiceListResponseModel>>;
  getInvoiceById(id: string): Promise<InvoiceResponseModel>;
  getTransactions(params: {
    tenantId?: string;
    page: number;
    pageSize: number;
  }): Promise<PagedResultModel<PaymentTransactionModel>>;

  // ── Billing Actions ──
  createCheckoutSession(
    tenantId: string,
    data: {
      editionId: string;
      subscriptionType: string;
      currency?: string;
      promoCode?: string;
      successUrl: string;
      cancelUrl: string;
      generateQrCode?: boolean;
      sendToEmail?: string;
      tenantName?: string;
      gatewayOverride?: string;
    },
  ): Promise<CheckoutSessionResponseModel>;
  createBillingPortal(tenantId: string, returnUrl: string): Promise<BillingPortalResponseModel>;
  cancelGatewaySubscription(tenantId: string, immediately: boolean): Promise<void>;

  // ── Dashboard & Revenue ──
  getDashboard(params?: { currency?: string }): Promise<BillingDashboardResponseModel>;
  createPaymentLink(
    tenantId: string,
    data: CreatePaymentLinkRequestModel,
  ): Promise<PaymentLinkResponseModel>;

  // ── PDF ──
  downloadInvoicePdf(invoiceId: string): Promise<Blob>;
  downloadInvoicePdfWithMeta?(invoiceId: string): Promise<BlobDownloadResult>;

  // ── Email ──
  sendInvoiceEmail(invoiceId: string): Promise<void>;

  // ── Payment Gateway Management ──
  getGateways(): Promise<GatewayListResponseModel>;
  testGatewayConnection(gateway: string): Promise<{ success: boolean; message: string }>;
  toggleGatewayStatus(
    gateway: string,
    enabled: boolean,
  ): Promise<{ success: boolean; message: string; enabled: boolean }>;
}

// ── Gateway Models ──
/**
 * Interface defining property specifications, keys types, and structural contract rules for gateway status model.
 */
export interface GatewayStatusModel {
  gateway: string;
  enabled: boolean;
  isDefault: boolean;
  supportsRecurring: boolean;
  supportsBillingPortal: boolean;
  supportedFeatures: string[];
}

/**
 * Interface defining property specifications, keys types, and structural contract rules for gateway list response model.
 */
export interface GatewayListResponseModel {
  defaultGateway: string;
  gateways: GatewayStatusModel[];
}
