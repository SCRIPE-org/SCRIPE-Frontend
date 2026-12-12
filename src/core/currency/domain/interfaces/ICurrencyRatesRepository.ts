/**
 * Repository contract for fetching normalized currency exchange rates.
 */
export interface ICurrencyRatesRepository {
  getRates(baseCurrency?: string): Promise<Record<string, number>>;
}
