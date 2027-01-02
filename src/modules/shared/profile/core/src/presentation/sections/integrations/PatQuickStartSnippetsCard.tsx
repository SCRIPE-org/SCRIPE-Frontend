"use client";

import { useState } from "react";
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@core/ui/card";
import { Button } from "@core/ui/button";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@core/ui/tabs";
import { Check, Copy, Terminal } from "lucide-react";

/** Props for PatQuickStartSnippetsCard. */
export interface PatQuickStartSnippetsCardProps {
  t: (key: string, params?: Record<string, string | number>) => string;
  tokenPrefix: string;
}

type SnippetTab = "curl" | "powershell" | "nodejs" | "dotnet";

const SNIPPET_LABELS: Record<SnippetTab, { tab: string; runtime: string }> = {
  curl: { tab: "cURL", runtime: "curl 8.3+ config" },
  powershell: { tab: "PowerShell", runtime: "PowerShell 7+" },
  nodejs: { tab: "Node.js", runtime: "Node.js 22+ · fetch" },
  dotnet: { tab: ".NET 10", runtime: "C# · .NET 10 HttpClient" },
};

const PAT_SNIPPETS: Record<SnippetTab, string> = {
  curl: `variable = "%SCRIPE_API_URL"
variable = "%SCRIPE_PAT"
expand-url = "{{SCRIPE_API_URL}}"
expand-header = "Authorization: Bearer {{SCRIPE_PAT}}"
header = "Accept: application/json"
proto = "=https"
globoff
max-time = 15
silent
output = "NUL"
write-out = "%{http_code}\\n"`,
  powershell: `& {
  $ErrorActionPreference = 'Stop'
  $http = $null
  $response = $null
  try {
    $url = [uri]$env:SCRIPE_API_URL
    $token = $env:SCRIPE_PAT
    if ($url.Scheme -ne 'https' -or [string]::IsNullOrWhiteSpace($token) -or $token -match '[\\r\\n]') {
      '000'
      return
    }
    $handler = [System.Net.Http.HttpClientHandler]::new()
    $handler.AllowAutoRedirect = $false
    $handler.UseCookies = $false
    $http = [System.Net.Http.HttpClient]::new($handler)
    $http.Timeout = [TimeSpan]::FromSeconds(15)
    $http.DefaultRequestHeaders.Authorization =
      [System.Net.Http.Headers.AuthenticationHeaderValue]::new('Bearer', $token)
    $http.DefaultRequestHeaders.Accept.ParseAdd('application/json')
    $response = $http.GetAsync($url, [System.Net.Http.HttpCompletionOption]::ResponseHeadersRead).GetAwaiter().GetResult()
    [int]$response.StatusCode
  } catch {
    '000'
  } finally {
    if ($null -ne $response) { $response.Dispose() }
    if ($null -ne $http) { $http.Dispose() }
  }
}`,
  nodejs: `try {
  const url = new URL(process.env.SCRIPE_API_URL);
  const token = process.env.SCRIPE_PAT;
  if (url.protocol !== "https:" || !token?.trim() || /[\\r\\n]/.test(token)) {
    console.log("000");
  } else {
    const response = await fetch(url, {
      headers: {
        Authorization: \`Bearer \${token}\`,
        Accept: "application/json",
      },
      redirect: "manual",
      signal: AbortSignal.timeout(15_000),
    });
    console.log(response.status);
    await response.body?.cancel().catch(() => {});
  }
} catch {
  console.log("000");
}`,
  dotnet: `using System;
using System.Net.Http;
using System.Net.Http.Headers;

try
{
    var url = new Uri(Environment.GetEnvironmentVariable("SCRIPE_API_URL") ?? "");
    var token = Environment.GetEnvironmentVariable("SCRIPE_PAT");
    if (url.Scheme != Uri.UriSchemeHttps || string.IsNullOrWhiteSpace(token) ||
        token.Contains('\\r') || token.Contains('\\n'))
    {
        Console.WriteLine("000");
        return;
    }

    using var http = new HttpClient(new HttpClientHandler {
        AllowAutoRedirect = false, UseCookies = false
    }) { Timeout = TimeSpan.FromSeconds(15) };
    using var request = new HttpRequestMessage(HttpMethod.Get, url);
    request.Headers.Authorization = new AuthenticationHeaderValue("Bearer", token);
    request.Headers.Accept.Add(new MediaTypeWithQualityHeaderValue("application/json"));
    using var response = await http.SendAsync(request, HttpCompletionOption.ResponseHeadersRead);
    Console.WriteLine((int)response.StatusCode);
}
catch
{
    Console.WriteLine("000");
}`,
};

const SNIPPET_TABS: readonly SnippetTab[] = ["curl", "powershell", "nodejs", "dotnet"];

/**
 * Developer integration quick-start examples using operator-supplied
 * HTTPS URL and runtime secret placeholders on /account/integrations/[id].
 */
export function PatQuickStartSnippetsCard({ t, tokenPrefix }: PatQuickStartSnippetsCardProps) {
  const [copiedTab, setCopiedTab] = useState<SnippetTab | null>(null);
  const displayPrefix = tokenPrefix.trim() || "scr_pat_";

  const handleCopy = async (tab: SnippetTab) => {
    try {
      await navigator.clipboard.writeText(PAT_SNIPPETS[tab]);
      setCopiedTab(tab);
      setTimeout(() => setCopiedTab(null), 1600);
    } catch {
      // Clipboard API unavailable
    }
  };

  return (
    <Card className="border border-nx-line bg-nx-surface hover:border-nx-line-hi transition-colors">
      <CardHeader className="pb-3">
        <div className="flex items-center gap-2">
          <Terminal className="size-4 text-nx-ink-3 shrink-0" aria-hidden="true" />
          <CardTitle className="text-base font-semibold text-nx-ink">
            {t("profile.integrations.quickStartTitle")}
          </CardTitle>
        </div>
        <CardDescription className="text-xs text-nx-ink-2">
          {t("profile.integrations.quickStartDesc")}
        </CardDescription>
        <p className="text-xs text-nx-ink-3 leading-relaxed">
          {t("profile.integrations.quickStartUrlHint")}{" "}
          <span className="inline-flex items-center gap-1 rounded-nx-sm border border-nx-line bg-nx-raised px-1.5 py-0.5 font-mono text-[11px] text-nx-ink-2">
            <span>{t("profile.integrations.quickStartPrefixHint")}:</span>
            <bdi dir="ltr">{displayPrefix}</bdi>
          </span>
        </p>
      </CardHeader>

      <CardContent>
        <Tabs defaultValue="curl">
          <TabsList variant="pill" className="h-9 mb-3">
            {SNIPPET_TABS.map((tab) => (
              <TabsTrigger key={tab} value={tab} className="text-xs">
                {SNIPPET_LABELS[tab].tab}
              </TabsTrigger>
            ))}
          </TabsList>

          {SNIPPET_TABS.map((tab) => (
            <TabsContent key={tab} value={tab} className="mt-0">
              <div className="rounded-nx-md border border-nx-line bg-nx-ground overflow-hidden">
                <div className="flex items-center justify-between gap-2 px-3.5 py-2 border-b border-nx-line bg-nx-raised">
                  <span className="text-[11px] font-mono uppercase text-nx-ink-3" dir="ltr">
                    {SNIPPET_LABELS[tab].runtime}
                  </span>
                  <Button
                    type="button"
                    variant="ghost"
                    size="sm"
                    onClick={() => void handleCopy(tab)}
                    className="h-7 px-2 text-[11px] gap-1"
                  >
                    {copiedTab === tab ? (
                      <>
                        <Check className="h-3 w-3 text-success" aria-hidden="true" />
                        <span>{t("profile.common.copied")}</span>
                      </>
                    ) : (
                      <>
                        <Copy className="h-3 w-3" aria-hidden="true" />
                        <span>{t("profile.common.copy")}</span>
                      </>
                    )}
                  </Button>
                </div>
                <pre
                  dir="ltr"
                  className="text-xs font-mono text-nx-ink-2 overflow-x-auto p-3.5 leading-relaxed text-left"
                >
                  <code>{PAT_SNIPPETS[tab]}</code>
                </pre>
              </div>
            </TabsContent>
          ))}
        </Tabs>
      </CardContent>
    </Card>
  );
}
