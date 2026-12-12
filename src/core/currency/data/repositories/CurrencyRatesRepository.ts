import type { ICurrencyRatesRepository } from "../../domain/interfaces/ICurrencyRatesRepository";
import type { CurrencyRatesService } from "../services/CurrencyRatesService";

/**
 * Default {@link ICurrencyRatesRepository} normalizing currency rate values to numbers.
 */
export class CurrencyRatesRepository implements ICurrencyRatesRepository {
  constructor(private readonly service: CurrencyRatesService) {}

  async getRates(baseCurrency: string = "USD"): Promise<Record<string, number>> {
    const data = await this.service.getRates(baseCurrency);
    const rates: Record<string, number> = {};
    for (const [key, value] of Object.entries(data || {})) {
      rates[key] = Number(value);
    }
    return rates;
  }
}
