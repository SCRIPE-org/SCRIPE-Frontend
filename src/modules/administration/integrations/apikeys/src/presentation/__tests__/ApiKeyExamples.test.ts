import { URL } from "node:url";
import vm from "node:vm";
import { describe, expect, it, vi } from "vitest";
import { apiKeyExamples } from "../components/apiKeyExamples";

const apiKey = "synthetic-diagnostics-key";
const apiUrl = "https://scripe.example.test/api/connect";

interface ExampleOptions {
  url?: string;
  key?: string;
  status?: number;
  failure?: Error;
}

function setup({ url = apiUrl, key = apiKey, status = 200, failure }: ExampleOptions = {}) {
  const output = vi.fn();
  const requests: Request[] = [];
  const text = vi.fn(async () => apiKey);
  const json = vi.fn(async () => ({ apiKey }));
  const fetch = vi.fn(async (input: URL | string, init: RequestInit) => {
    requests.push(new Request(String(input), init));
    if (failure) throw failure;
    return { status, body: { cancel: async () => {} }, text, json };
  });

  const run = async () => {
    await vm.runInNewContext(
      `(async () => {\n${apiKeyExamples.node}\n})()`,
      {
        AbortSignal,
        Headers,
        Request,
        URL,
        fetch,
        process: { env: { SCRIPE_API_URL: url, SCRIPE_API_KEY: key } },
        console: { log: output, error: output, warn: output, info: output, debug: output },
      },
      { filename: "scripe-api-key-example.js", timeout: 1_000 },
    );
  };
  return { run, fetch, requests, output, text, json };
}

describe("copied API key examples", () => {
  it.each([200, 302, 401, 429])(
    "prints only HTTP status %i and does not follow redirects",
    async (status) => {
      const { run, requests, output, text, json } = setup({ status });

      await run();

      expect(requests).toHaveLength(1);
      const [request] = requests;
      expect(request?.url).toBe(apiUrl);
      expect(request?.headers.get("X-API-Key")).toBe(apiKey);
      expect(request?.redirect).toBe("manual");
      expect(output.mock.calls.map((call) => call.map(String))).toEqual([[String(status)]]);
      expect(text).not.toHaveBeenCalled();
      expect(json).not.toHaveBeenCalled();
    },
  );

  it.each([
    { scenario: "malformed URL", url: `invalid-url-${apiKey}`, requestCount: 0 },
    { scenario: "HTTP URL", url: "http://scripe.example.test/api/connect", requestCount: 0 },
    { scenario: "malformed header", key: `${apiKey}\ninvalid`, requestCount: 0 },
    {
      scenario: "transport failure",
      failure: new Error(`Request failed for ${apiUrl} with ${apiKey}`),
      requestCount: 1,
    },
  ])("emits only a sanitized status for $scenario", async ({ requestCount, ...options }) => {
    const { run, requests, output } = setup(options);

    await run();

    expect(requests).toHaveLength(requestCount);
    expect(output.mock.calls).toHaveLength(1);
    expect(output.mock.calls[0]).toHaveLength(1);
    expect(output.mock.calls[0]?.[0]).toBe("000");
  });

  it("suppresses curl transport diagnostics", () => {
    expect(apiKeyExamples.cmd).toMatch(/^silent\s*$/m);
    expect(apiKeyExamples.cmd).not.toMatch(/^\s*(?:show-error|verbose|trace(?:-ascii)?)\b/m);
  });
});
