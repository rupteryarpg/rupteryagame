# Gera os golpes da Arqueira (Rupterya) pelo kmd-generate, um por pasta em arqueira\
$base = $PSScriptRoot; $repo = Join-Path $base 'kimodo.cpp'
$out = Join-Path $base 'arqueira2'; New-Item -ItemType Directory -Force $out | Out-Null
Start-Transcript -Path (Join-Path $out 'log.txt') | Out-Null
Get-Process kimodo-demo, kmd-generate -ErrorAction SilentlyContinue | Stop-Process -Force
$env:Path = "$repo\build\bin\Release;$repo\build\Release;" + $env:Path
$env:KIMODO_BACKEND = 'vulkan'
$gen = "$repo\build\Release\kmd-generate.exe"
$pedidos = [ordered]@{
  basic  = 'A person stands sideways, raises the left arm straight forward at shoulder height, pulls the right hand back to the chin as if drawing a bow, then releases and lowers both arms.'
  shoot  = 'A person in a wide stance extends the left arm straight forward, pulls the right hand far back past the ear, holds still for a moment, then releases with the right hand flying backward.'
  leque  = 'A person extends the left arm forward and quickly pulls the right hand back to the chin three times in a row, turning the upper body from left to right.'
  recuo  = 'A person jumps backward with both feet, lands in a crouch and extends the left arm forward while pulling the right hand back to the chin.'
  aim    = 'A person extends the left arm straight forward at shoulder height and holds the right hand at the chin, standing still and aiming.'
}
foreach ($semente in 7, 21) {
  foreach ($k in $pedidos.Keys) {
    $d = Join-Path $out "$k-$semente"; New-Item -ItemType Directory -Force $d | Out-Null
    [IO.File]::WriteAllText("$d\prompt.txt", $pedidos[$k])
    $t0 = Get-Date
    & $gen "$repo\models\kimodo-soma-rp-v1.1-f32.gguf" "$repo\Llama-3-Kimodo-Q8_0.gguf" "$d\prompt.txt" 90 100 $semente $d 2>&1 | Out-File -Encoding utf8 "$d\saida.txt"
    Write-Host "$k $semente -> código $LASTEXITCODE, $([int]((Get-Date) - $t0).TotalSeconds) s"
  }
}
Stop-Transcript | Out-Null
Write-Host 'Pronto. Pode fechar esta janela.'
