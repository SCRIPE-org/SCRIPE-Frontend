import { V1 } from "@core/config/api-endpoints/_shared";

/** Currency exchange rate endpoint builders. */
export const CURRENCY_RATES_ENDPOINTS = {
  RATES: (baseCurrency: string = "USD") => `${V1}/currency/rates?baseCurrency=${baseCurrency}`,
} as const;
