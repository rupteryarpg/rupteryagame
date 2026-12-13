# Gera os golpes do Guerreiro (Rupterya) pelo kmd-generate, um por pasta em guerreiro\
$base = $PSScriptRoot; $repo = Join-Path $base 'kimodo.cpp'
$out = Join-Path $base 'guerreiro'; New-Item -ItemType Directory -Force $out | Out-Null
Start-Transcript -Path (Join-Path $out 'log.txt') | Out-Null
Get-Process kimodo-demo, kmd-generate -ErrorAction SilentlyContinue | Stop-Process -Force
$env:Path = "$repo\build\bin\Release;$repo\build\Release;" + $env:Path
$env:KIMODO_BACKEND = 'vulkan'
$gen = "$repo\build\Release\kmd-generate.exe"
$pedidos = [ordered]@{
  basic1 = 'A warrior holding a sword in the right hand and a shield on the left arm does one quick horizontal sword slash from right to left, then returns to a guard stance.'
  basic2 = 'A warrior holding a sword in the right hand and a shield on the left arm does one quick backhand sword slash from left to right, then returns to a guard stance.'
  slash3 = 'A warrior holding a sword in the right hand and a shield on the left arm raises the sword high above the head and smashes it down hard in front, then returns to a guard stance.'
  taunt  = 'A warrior holding a sword in the right hand and a shield on the left arm bangs the sword against the shield and roars, leaning forward with chest out.'
  charge = 'A warrior holding a shield in front with the left arm lunges forward and bashes with the shield, sword held low in the right hand.'
  spin   = 'A warrior holding a sword out to the side in the right hand spins around in place one full turn in a whirlwind sword attack, ending facing forward.'
}
foreach ($k in $pedidos.Keys) {
  $d = Join-Path $out $k; New-Item -ItemType Directory -Force $d | Out-Null
  [IO.File]::WriteAllText("$d\prompt.txt", $pedidos[$k])
  $t0 = Get-Date
  & $gen "$repo\models\kimodo-soma-rp-v1.1-f32.gguf" "$repo\Llama-3-Kimodo-Q8_0.gguf" "$d\prompt.txt" 90 100 7 $d 2>&1 | Out-File -Encoding utf8 "$d\saida.txt"
  Write-Host "$k -> código $LASTEXITCODE, $([int]((Get-Date) - $t0).TotalSeconds) s"
}
Stop-Transcript | Out-Null
Write-Host 'Pronto. Pode fechar esta janela.'
