# Local test server: serves the site/ folder on localhost only.
$root = [IO.Path]::GetFullPath((Join-Path (Split-Path $PSScriptRoot) 'site')) + '\'
$types = @{ '.html' = 'text/html; charset=utf-8'; '.css' = 'text/css; charset=utf-8'; '.js' = 'text/javascript; charset=utf-8'; '.json' = 'application/json; charset=utf-8' }
$l = New-Object System.Net.HttpListener
$l.Prefixes.Add('http://localhost:8765/')
$l.Start()
Write-Output 'listening on http://localhost:8765/'
while ($l.IsListening) {
  $c = $l.GetContext()
  $n = [Uri]::UnescapeDataString($c.Request.Url.AbsolutePath).TrimStart('/')
  if ($n -eq '') { $n = 'index.html' }
  try {
    $f = [IO.Path]::GetFullPath((Join-Path $root $n)); $x = [IO.Path]::GetExtension($f)
    # Only known file types that really sit inside site/
    if ($f.StartsWith($root, [StringComparison]::OrdinalIgnoreCase) -and $types.ContainsKey($x) -and [IO.File]::Exists($f)) {
      $b = [IO.File]::ReadAllBytes($f)
      $c.Response.ContentType = $types[$x]
      $c.Response.Headers.Add('Cache-Control', 'no-store')
      $c.Response.OutputStream.Write($b, 0, $b.Length)
    } else { $c.Response.StatusCode = 404; Write-Output "404 $n" }
  } catch { Write-Output $_.Exception.Message }
  try { $c.Response.Close() } catch { }
}
