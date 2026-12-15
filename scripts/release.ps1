$ErrorActionPreference = 'Stop'
Set-Location (Split-Path $PSScriptRoot)
$config = (Get-Content app.json -Raw | ConvertFrom-Json).expo
$env:NODE_ENV = 'production'
if (!$env:ANDROID_HOME) { $env:ANDROID_HOME = "$env:LOCALAPPDATA\Android\Sdk" }
if (!$env:JAVA_HOME) {
  $jdk = Get-ChildItem 'C:\Program Files\Microsoft\jdk-17*' -Directory | Select-Object -First 1
  if ($jdk) { $env:JAVA_HOME = $jdk.FullName }
}
$tools = "$env:ANDROID_HOME\build-tools\37.0.0"
$keys = "$env:USERPROFILE\.repixel-signing"
$store = "$keys\RePixel.p12"
$password = Import-Clixml "$keys\password.xml"
function Assert-Success($stage) {
  if ($LASTEXITCODE -ne 0) { throw "$stage failed ($LASTEXITCODE)" }
}
node node_modules/expo/bin/cli prebuild --platform android --no-install --no-clean
Assert-Success 'Prebuild'
.\android\gradlew.bat -p android app:assembleRelease '-PreactNativeArchitectures=arm64-v8a,x86_64' --max-workers=5 --console=plain
Assert-Success 'Gradle'
New-Item dist -ItemType Directory -Force | Out-Null
$output = "dist\RePixel-$($config.version).apk"
$temp = ".expo\verified-$([guid]::NewGuid()).apk"
try {
  $env:REPIXEL_PASS = [Net.NetworkCredential]::new('', $password).Password
  & "$tools\apksigner.bat" sign --ks $store --ks-key-alias repixel --ks-pass env:REPIXEL_PASS --v4-signing-enabled false --out $temp android/app/build/outputs/apk/release/app-release.apk
  Assert-Success 'Signing'
} finally {
  Remove-Item Env:REPIXEL_PASS -ErrorAction SilentlyContinue
}
$cert = & "$tools\apksigner.bat" verify --print-certs $temp
Assert-Success 'Signature'
if (!($cert -match 'SHA-256 digest: c2b6624a5f15f7b12b8933cd643c6f781cbe1ef83a83d71c3644b1cf9f78084c')) { throw 'Unexpected signer' }
$info = & "$tools\aapt.exe" dump badging $temp
Assert-Success 'Manifest'
if ($info -match 'android.permission.INTERNET' -or $info -notcontains "application-label:'RePixel'") { throw 'Invalid permissions or label' }
$expected = "package: name='$($config.android.package)' versionCode='$($config.android.versionCode)' versionName='$($config.version)'"
if (!$info[0].StartsWith($expected)) { throw 'Version or package mismatch' }
Copy-Item -LiteralPath $temp -Destination $output -Force
Remove-Item -LiteralPath $temp
Get-FileHash $output | Format-List
