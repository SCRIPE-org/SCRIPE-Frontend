import type { IApiService } from "@core/interfaces/api.interface";
import { CURRENCY_RATES_ENDPOINTS } from "./currency-rates.endpoints";

/**
 * HTTP service fetching currency exchange rates via {@link IApiService}.
 */
export class CurrencyRatesService {
  constructor(private readonly apiService: IApiService) {}

  getRates(baseCurrency: string = "USD"): Promise<Record<string, number>> {
    return this.apiService.get<Record<string, number>>(
      CURRENCY_RATES_ENDPOINTS.RATES(baseCurrency),
    );
  }
}
