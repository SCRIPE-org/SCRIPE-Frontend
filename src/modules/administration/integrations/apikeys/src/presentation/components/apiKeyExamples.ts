/** Static server-side templates. No record, credential, or tenant data enters these strings. */
export const apiKeyExamples = {
  powershell: `& {
  $ErrorActionPreference = 'Stop'
  $url = [uri]$env:SCRIPE_API_URL
  $key = $env:SCRIPE_API_KEY
  if ($url.Scheme -ne 'https' -or [string]::IsNullOrWhiteSpace($key)) { throw 'SCRIPE_API_URL / SCRIPE_API_KEY' }
  $handler = [System.Net.Http.HttpClientHandler]::new()
  $handler.AllowAutoRedirect = $false
  $handler.UseCookies = $false
  $http = [System.Net.Http.HttpClient]::new($handler)
  $response = $null
  try {
    $http.Timeout = [TimeSpan]::FromSeconds(15)
    $http.DefaultRequestHeaders.Add('X-API-Key', $key)
    $mode = [System.Net.Http.HttpCompletionOption]::ResponseHeadersRead
    $response = $http.GetAsync($url, $mode).GetAwaiter().GetResult()
    [int]$response.StatusCode
  } finally {
    if ($null -ne $response) { $response.Dispose() }
    $http.Dispose()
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
show-error
output = "NUL"
write-out = "%{http_code}\\n"`,
  dotnet: `using System;
using System.Net.Http;

var url = new Uri(Environment.GetEnvironmentVariable("SCRIPE_API_URL") ?? "");
var key = Environment.GetEnvironmentVariable("SCRIPE_API_KEY");
if (url.Scheme != Uri.UriSchemeHttps || string.IsNullOrWhiteSpace(key))
    throw new InvalidOperationException("SCRIPE_API_URL / SCRIPE_API_KEY");

using var http = new HttpClient(new HttpClientHandler {
    AllowAutoRedirect = false, UseCookies = false
}) { Timeout = TimeSpan.FromSeconds(15) };
using var request = new HttpRequestMessage(HttpMethod.Get, url);
request.Headers.Add("X-API-Key", key);
using var response = await http.SendAsync(request, HttpCompletionOption.ResponseHeadersRead);
Console.WriteLine((int)response.StatusCode);`,
  node: `const url = new URL(process.env.SCRIPE_API_URL);
const key = process.env.SCRIPE_API_KEY;
if (url.protocol !== "https:" || !key) {
  throw new Error("SCRIPE_API_URL / SCRIPE_API_KEY");
}

const response = await fetch(url, {
  headers: { "X-API-Key": key },
  redirect: "manual",
  signal: AbortSignal.timeout(15_000),
});
console.log(response.status);
await response.body?.cancel();`,
} as const;
