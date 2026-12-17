# addons.mozilla.org'a yüklenecek zip'i dist/ içine oluşturur.
$ErrorActionPreference = 'Stop'
Set-Location $PSScriptRoot

$version = (Get-Content manifest.json -Raw | ConvertFrom-Json).version
New-Item -ItemType Directory -Force dist | Out-Null
$out = "dist/popup-video-for-instagram-$version.zip"
if (Test-Path $out) { Remove-Item $out }

# Compress-Archive (PS 5.1) alt klasörlerde ters bölü kullanıyor, Mozilla bunu kabul etmiyor.
Add-Type -AssemblyName System.IO.Compression, System.IO.Compression.FileSystem
$zip = [IO.Compression.ZipFile]::Open((Join-Path $PWD $out), 'Create')
foreach ($f in 'manifest.json', 'content.js', 'icons/icon.svg') {
  [IO.Compression.ZipFileExtensions]::CreateEntryFromFile($zip, (Join-Path $PWD $f), $f) | Out-Null
}
$zip.Dispose()
Write-Host $out
