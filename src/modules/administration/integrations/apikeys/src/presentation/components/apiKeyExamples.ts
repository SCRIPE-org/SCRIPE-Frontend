/** Static server-side templates. No record, credential, or tenant data enters these strings. */
export const apiKeyExamples = {
  powershell: `& {
  $ErrorActionPreference = 'Stop'
  $http = $null
  $response = $null
  try {
    $url = [uri]$env:SCRIPE_API_URL
    $key = $env:SCRIPE_API_KEY
    if ($url.Scheme -ne 'https' -or [string]::IsNullOrWhiteSpace($key) -or $key -match '[\\r\\n]') {
      '000'
      return
    }
    $handler = [System.Net.Http.HttpClientHandler]::new()
    $handler.AllowAutoRedirect = $false
    $handler.UseCookies = $false
    $http = [System.Net.Http.HttpClient]::new($handler)
    $http.Timeout = [TimeSpan]::FromSeconds(15)
    $http.DefaultRequestHeaders.Add('X-API-Key', $key)
    $mode = [System.Net.Http.HttpCompletionOption]::ResponseHeadersRead
    $response = $http.GetAsync($url, $mode).GetAwaiter().GetResult()
    [int]$response.StatusCode
  } catch {
    '000'
  } finally {
    if ($null -ne $response) { $response.Dispose() }
    if ($null -ne $http) { $http.Dispose() }
  }
}`,
  cmd: `variable = "%SCRIPE_API_URL"
variable = "%SCRIPE_API_KEY"
expand-url = "{{SCRIPE_API_URL}}"
expand-header = "X-API-Key: {{SCRIPE_API_KEY}}"
proto = "=https"
globoff
max-time = 15
silent
output = "NUL"
write-out = "%{http_code}\\n"`,
  dotnet: `using System;
using System.Net.Http;

try
{
    var url = new Uri(Environment.GetEnvironmentVariable("SCRIPE_API_URL") ?? "");
    var key = Environment.GetEnvironmentVariable("SCRIPE_API_KEY");
    if (url.Scheme != Uri.UriSchemeHttps || string.IsNullOrWhiteSpace(key) ||
        key.Contains('\\r') || key.Contains('\\n'))
    {
        Console.WriteLine("000");
        return;
    }

    using var http = new HttpClient(new HttpClientHandler {
        AllowAutoRedirect = false, UseCookies = false
    }) { Timeout = TimeSpan.FromSeconds(15) };
    using var request = new HttpRequestMessage(HttpMethod.Get, url);
    request.Headers.Add("X-API-Key", key);
    using var response = await http.SendAsync(request, HttpCompletionOption.ResponseHeadersRead);
    Console.WriteLine((int)response.StatusCode);
}
catch
{
    Console.WriteLine("000");
}`,
  node: `try {
  const url = new URL(process.env.SCRIPE_API_URL);
  const key = process.env.SCRIPE_API_KEY;
  if (url.protocol !== "https:" || !key?.trim() || /[\\r\\n]/.test(key)) {
    console.log("000");
  } else {
    const response = await fetch(url, {
      headers: { "X-API-Key": key },
      redirect: "manual",
      signal: AbortSignal.timeout(15_000),
    });
    console.log(response.status);
    await response.body?.cancel().catch(() => {});
  }
} catch {
  console.log("000");
}`,
} as const;
