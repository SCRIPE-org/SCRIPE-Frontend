import { resolveIntlLocale } from "@core/common/utils";
import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { I18nProvider } from "@core/providers/i18n-provider";
import { ar, en } from "../../../locales";
import { ApiKeyChartSection } from "../components/ApiKeyChartSection";

type ChartProps = {
  ariaLabel: string;
  data: { errorRate: number; label: string }[];
  valueFormatter: (value: number) => string;
  yTickFormatter: (value: number) => string;
};

vi.mock("@core/ui/chart", () => ({
  chartColor: vi.fn(),
  ScripeBarChart: ({ ariaLabel, data, valueFormatter, yTickFormatter }: ChartProps) => (
    <output data-testid="chart-values" data-period={data[0]!.label} aria-label={ariaLabel}>
      {valueFormatter(data[0]!.errorRate)} / {yTickFormatter(data[0]!.errorRate)}
    </output>
  ),
}));

describe("API key activity chart", () => {
  it.each(["ar", "en"] as const)(
    "keeps small error rates and identifies the metric and period in %s",
    (language) => {
      const chart = { ar, en }[language].apikeys.chart;
      const result = render(
        <I18nProvider isolatedPreview initialLanguage={language} locales={[{ ar, en }]}>
          <ApiKeyChartSection
            range="7d"
            view="errors"
            data={[
              {
                period: "2026-01-02T00:00:00Z",
                successHits: 999,
                failureHits: 1,
                totalHits: 1000,
                avgResponseTimeMs: 10,
              },
            ]}
            onRangeChange={vi.fn()}
            onViewChange={vi.fn()}
            isLoading={false}
          />
        </I18nProvider>,
      );
      const expected = new Intl.NumberFormat(resolveIntlLocale(language), {
        style: "percent",
        maximumFractionDigits: 3,
      }).format(0.001);
      const output = result.getByTestId("chart-values");
      expect(output.textContent).toBe(`${expected} / ${expected}`);
      const period = output.getAttribute("data-period");
      expect(period).toContain("2");
      expect(period).toMatch(language === "ar" ? /يناير/ : /Jan/);
      expect(output.getAttribute("aria-label")).toContain(chart.view.errors);
      expect(output.getAttribute("aria-label")).toContain(chart.range["7d"]);
    },
  );
});
