# 과학탐구실 미리보기 서버
# 이 컴퓨터 안에서만 열리는 작은 웹 서버입니다. (http://localhost:8765)
# 서버실행.bat 이 이 파일을 실행합니다. 끝내려면 창을 닫으세요.
param(
  [string]$Root = (Split-Path -Parent $PSScriptRoot),
  [int]$Port = 8765,
  [switch]$Open
)

$Root = [IO.Path]::GetFullPath($Root)
$listener = New-Object System.Net.HttpListener
$listener.Prefixes.Add("http://localhost:$Port/")
try {
  $listener.Start()
} catch {
  Write-Host "포트 $Port 를 열 수 없습니다. 이미 서버 창이 열려 있는지 확인하세요." -ForegroundColor Red
  if ($Open) { Start-Process "http://localhost:$Port/" }
  Read-Host "Enter 키를 누르면 닫힙니다"
  exit 1
}

Write-Host "과학탐구실 서버 실행 중: http://localhost:$Port/"
Write-Host "이 창을 닫으면 서버가 꺼집니다."
if ($Open) { Start-Process "http://localhost:$Port/" }

$types = @{
  ".html" = "text/html; charset=utf-8"
  ".css"  = "text/css; charset=utf-8"
  ".js"   = "application/javascript; charset=utf-8"
  ".csv"  = "text/csv; charset=utf-8"
  ".md"   = "text/plain; charset=utf-8"
  ".png"  = "image/png"
  ".jpg"  = "image/jpeg"
  ".svg"  = "image/svg+xml"
}

while ($listener.IsListening) {
  $ctx = $listener.GetContext()
  $path = [Uri]::UnescapeDataString($ctx.Request.Url.AbsolutePath.TrimStart('/'))
  if ($path -eq '') { $path = 'index.html' }
  $file = [IO.Path]::GetFullPath((Join-Path $Root $path))

  if ($file.StartsWith($Root) -and (Test-Path $file -PathType Leaf)) {
    $bytes = [IO.File]::ReadAllBytes($file)
    $ext = [IO.Path]::GetExtension($file).ToLower()
    $ctx.Response.ContentType = if ($types.ContainsKey($ext)) { $types[$ext] } else { "application/octet-stream" }
    $ctx.Response.Headers.Add("Cache-Control", "no-store")  # CSV를 고치면 새로고침에 바로 반영
    $ctx.Response.OutputStream.Write($bytes, 0, $bytes.Length)
  } else {
    $ctx.Response.StatusCode = 404
  }
  $ctx.Response.Close()
}
