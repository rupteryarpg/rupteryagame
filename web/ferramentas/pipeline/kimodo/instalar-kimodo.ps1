# Instala e configura o kimodo.cpp (animação 3D por texto, modelo Kimodo da NVIDIA) neste Windows.
# Detecta a GPU, instala o que faltar (winget), clona, baixa só o SOMA RP v1.1 + codificador Q8_0, compila
# (Vulkan quando há GPU, senão CPU), sobe o demo na porta 8094, gera "a person waving" e monta o three-demo.
# Tudo fica registrado em instalacao.log ao lado deste arquivo.
$ErrorActionPreference = 'Stop'
$ProgressPreference = 'SilentlyContinue'
$base = if ($PSScriptRoot) { $PSScriptRoot } else { Join-Path ([Environment]::GetFolderPath('MyDocuments')) 'kimodo-ai' }
$repo = Join-Path $base 'kimodo.cpp'
New-Item -ItemType Directory -Force $base | Out-Null
Start-Transcript -Path (Join-Path $base 'instalacao.log') -Append | Out-Null
$instalado = @()
function Etapa($t) { Write-Host "`n==== [$(Get-Date -Format HH:mm:ss)] $t" -ForegroundColor Cyan }
function AtualizarPath {
  $env:Path = [Environment]::GetEnvironmentVariable('Path','Machine') + ';' + [Environment]::GetEnvironmentVariable('Path','User')
  $vk = [Environment]::GetEnvironmentVariable('VULKAN_SDK','Machine'); if ($vk) { $env:VULKAN_SDK = $vk }
}
function Tem($c) { [bool](Get-Command $c -ErrorAction SilentlyContinue) }
function Instalar($id, [string[]]$extra = @()) {
  Write-Host "Instalando $id ..."
  winget.exe install --id $id -e --source winget --accept-package-agreements --accept-source-agreements --disable-interactivity @extra
  Write-Host "winget $id -> código $LASTEXITCODE"
  $script:instalado += $id
  AtualizarPath
}
try {
  Etapa 'Detectando sistema e GPU'
  $so = Get-CimInstance Win32_OperatingSystem
  $ram = [math]::Round((Get-CimInstance Win32_ComputerSystem).TotalPhysicalMemory / 1GB, 1)
  $gpus = @(Get-CimInstance Win32_VideoController | Where-Object { $_.Name -notmatch 'Basic|Remote|Virtual|Parsec|Mirage' })
  $nomes = ($gpus | ForEach-Object Name) -join ' | '
  $fab = 'nenhuma'
  if ($nomes -match 'NVIDIA|GeForce|RTX|GTX|Quadro') { $fab = 'NVIDIA' } elseif ($nomes -match 'AMD|Radeon') { $fab = 'AMD' } elseif ($nomes -match 'Intel') { $fab = 'Intel' }
  $vram = 0
  Get-ChildItem 'HKLM:\SYSTEM\ControlSet001\Control\Class\{4d36e968-e325-11ce-bfc1-08002be10318}' -ErrorAction SilentlyContinue | ForEach-Object {
    $v = (Get-ItemProperty $_.PSPath -Name 'HardwareInformation.qwMemorySize' -ErrorAction SilentlyContinue).'HardwareInformation.qwMemorySize'
    if ($v -and $v -gt $vram) { $vram = $v } }
  $vramGB = [math]::Round($vram / 1GB, 1)
  $livre = [math]::Round((Get-PSDrive ($base.Substring(0,1))).Free / 1GB, 1)
  Write-Host "Sistema: $($so.Caption) ($($so.OSArchitecture)) | RAM: $ram GB | GPU: $nomes ($fab, $vramGB GB) | livre no disco: $livre GB"
  if ($livre -lt 25) { Write-Warning "Pouco espaço livre ($livre GB): os modelos e a compilação usam uns 20 GB." }

  Etapa '1. Dependências'
  AtualizarPath
  if (-not (Tem git)) { Instalar 'Git.Git' }
  $cm = (Get-Command cmake -ErrorAction SilentlyContinue)
  if (-not $cm -or [version]((cmake --version | Select-Object -First 1) -replace '[^\d\.]','') -lt [version]'3.25') { Instalar 'Kitware.CMake' }
  # python de verdade (o "python" do Windows pode ser só o atalho da Microsoft Store)
  function AcharPython {
    $c = @()
    if (Get-Command py.exe -ErrorAction SilentlyContinue) { try { $c += (& py.exe -3 -c "import sys; print(sys.executable)" 2>$null) } catch {} }
    $c += Get-ChildItem "$env:LOCALAPPDATA\Programs\Python\Python3*\python.exe", "$env:ProgramFiles\Python3*\python.exe" -ErrorAction SilentlyContinue | Sort-Object FullName -Descending | ForEach-Object FullName
    foreach ($x in $c) { if ($x -and (Test-Path $x)) { $v = & $x -c "import sys; print(sys.version_info[1])" 2>$null; if ([int]"0$v" -ge 10) { return $x } } }
    return $null
  }
  $pyexe = AcharPython
  if (-not $pyexe) { Instalar 'Python.Python.3.12'; $pyexe = AcharPython }
  if (-not $pyexe) { throw 'Python 3.10+ não encontrado depois de instalar.' }
  Write-Host "Python: $pyexe"
  function Py { & $script:pyexe @args }
  $vswhere = "${env:ProgramFiles(x86)}\Microsoft Visual Studio\Installer\vswhere.exe"
  $vs = if (Test-Path $vswhere) { & $vswhere -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath } else { $null }
  if (-not $vs) {
    Instalar 'Microsoft.VisualStudio.2022.BuildTools' @('--override', '--wait --passive --norestart --add Microsoft.VisualStudio.Workload.VCTools --includeRecommended')
    $vs = & $vswhere -latest -products * -requires Microsoft.VisualStudio.Component.VC.Tools.x86.x64 -property installationPath
  }
  if (-not $vs) { throw 'O compilador C++ (Visual Studio Build Tools) não foi instalado.' }
  $usarVulkan = $false
  if ($fab -ne 'nenhuma') {
    if (-not $env:VULKAN_SDK) { Instalar 'KhronosGroup.VulkanSDK' }
    if (-not $env:VULKAN_SDK) { Write-Warning 'Vulkan SDK não instalado (a permissão do Windows foi negada ou fechada?). Vou compilar em modo CPU.' }
    $usarVulkan = [bool]$env:VULKAN_SDK -and (Test-Path "$env:WINDIR\System32\vulkan-1.dll")
  }
  if (-not (Tem go)) { Instalar 'GoLang.Go' }
  if (-not (Tem npm)) { Instalar 'OpenJS.NodeJS.LTS' }
  AtualizarPath

  Etapa '2. Clonando kimodo.cpp'
  if (-not (Test-Path (Join-Path $repo '.git'))) { git clone https://github.com/localai-org/kimodo.cpp $repo }
  Set-Location $repo
  git submodule update --init --recursive

  Etapa '3. huggingface_hub'
  Py -m pip install --upgrade huggingface_hub

  Etapa '4. Baixando SOMA RP v1.1 + codificador Q8_0 (em paralelo com a compilação)'
  $baixar = Start-Process -FilePath $pyexe -ArgumentList @('scripts\download_gguf_weights.py', '--output', $repo, '--model', 'soma-rp-v1.1') -WorkingDirectory $repo -PassThru -NoNewWindow -RedirectStandardOutput (Join-Path $base 'download.log') -RedirectStandardError (Join-Path $base 'download-erros.log')

  Etapa "5. Compilando (Vulkan: $usarVulkan)"
  function Compilar($pasta, $vk) {
    cmake -S $repo -B $pasta -G 'Visual Studio 17 2022' -A x64 -DKIMODO_BUILD_TESTS=ON "-DKIMODO_ENABLE_VULKAN=$(if ($vk) {'ON'} else {'OFF'})"
    if ($LASTEXITCODE -ne 0) { return $false }
    cmake --build $pasta --config Release --parallel --target kmd-generate kmd-inspect
    return ($LASTEXITCODE -eq 0)
  }
  $build = Join-Path $repo 'build'
  $ok = Compilar $build $usarVulkan
  if (-not $ok -and $usarVulkan) { Write-Warning 'A compilação com Vulkan falhou; compilando em modo CPU.'; $usarVulkan = $false; $build = Join-Path $repo 'build-cpu'; $ok = Compilar $build $false }
  if (-not $ok) { throw 'A compilação falhou (veja o log acima).' }
  $gen = (Get-ChildItem $build -Recurse -Filter kmd-generate.exe | Select-Object -First 1).FullName
  $pastasDll = @(Get-ChildItem $build -Recurse -Filter 'ggml*.dll' | ForEach-Object DirectoryName) + @(Split-Path $gen)
  $dlls = ($pastasDll | Sort-Object -Unique) -join ';'
  Write-Host "Pastas das DLLs: $dlls"
  # placa com até 8 GB: o codificador de texto vai para a placa em blocos de 8 camadas (o padrão do demo, 32, pede uns 10 GB)
  $chunk = if ($vram -gt 0 -and $vram -lt 12GB) { '8' } else { '32' }
  $limite = if ($vram -gt 0) { [string][int](($vram / 1MB) * 0.7) } else { '6000' }
  Push-Location $repo; go build -o (Join-Path $build 'kimodo-demo.exe') ./demo; Pop-Location
  if ($LASTEXITCODE -ne 0) { throw 'Falha ao compilar o demo (Go).' }

  Write-Host 'Esperando o download terminar...'
  $baixar.WaitForExit()
  # (o ExitCode do Start-Process às vezes volta vazio no Windows PowerShell: quem decide é o aviso de sucesso do script)
  if (-not (Select-String -Path (Join-Path $base 'download.log') -Pattern 'downloaded and verified successfully' -Quiet)) { throw "Download dos modelos falhou (veja $base\download-erros.log)." }
  $motion = Join-Path $repo 'models\kimodo-soma-rp-v1.1-f32.gguf'
  $texto = (Get-ChildItem $repo -Recurse -Filter 'Llama-3-Kimodo-Q8_0.gguf' | Select-Object -First 1).FullName
  if (-not (Test-Path $motion) -or -not $texto) { throw 'Modelos não encontrados depois do download.' }
  $backend = if ($usarVulkan) { 'vulkan' } else { 'cpu' }

  # scripts para o dia a dia
  @"
`$env:Path = '$dlls;' + `$env:Path
`$env:KIMODO_BACKEND = '$backend'
`$env:KIMODO_TEXT_LAYER_CHUNK = '$chunk'
`$env:KIMODO_TEXT_RESIDENT_LIMIT_MIB = '$limite'
Set-Location '$repo'
& '$build\kimodo-demo.exe' -addr 127.0.0.1:8094 -generator '$gen' -soma-rp-model '$motion' -text-q8-bundle '$texto'
"@ | Set-Content -Encoding UTF8 (Join-Path $base 'iniciar-demo.ps1')
  @"
param([Parameter(Mandatory=`$true)][string]`$Texto, [int]`$Quadros = 120, [int]`$Seed = 42)
`$env:Path = '$dlls;' + `$env:Path
`$env:KIMODO_BACKEND = '$backend'
`$env:KIMODO_TEXT_LAYER_CHUNK = '$chunk'
`$env:KIMODO_TEXT_RESIDENT_LIMIT_MIB = '$limite'
`$saida = Join-Path '$base\animacoes' (Get-Date -Format 'yyyyMMdd-HHmmss')
New-Item -ItemType Directory -Force `$saida | Out-Null
[IO.File]::WriteAllText((Join-Path `$saida 'prompt.txt'), `$Texto)
& '$gen' '$motion' '$texto' (Join-Path `$saida 'prompt.txt') `$Quadros 100 `$Seed `$saida
& '$pyexe' '$repo\scripts\export_glb.py' --motion-dir `$saida --output (Join-Path `$saida 'animation.glb')
Write-Host "Animação: `$saida\animation.glb"
"@ | Set-Content -Encoding UTF8 (Join-Path $base 'gerar-animacao.ps1')

  Etapa '6. Demo na porta 8094 e animação de teste'
  # um demo de uma rodada anterior ocupa a porta 8094: fecha antes de abrir o novo
  Get-Process kimodo-demo, kmd-generate -ErrorAction SilentlyContinue | Stop-Process -Force
  Start-Sleep 2
  Start-Process powershell -ArgumentList @('-NoExit', '-ExecutionPolicy', 'Bypass', '-File', (Join-Path $base 'iniciar-demo.ps1'))
  $pronto = $false
  for ($i = 0; $i -lt 60 -and -not $pronto; $i++) { Start-Sleep 5; try { Invoke-RestMethod http://127.0.0.1:8094/api/models | Out-Null; $pronto = $true } catch {} }
  if (-not $pronto) { throw 'O demo não respondeu na porta 8094.' }
  $corpo = @{ prompt = 'a person waving'; frames = 120; seed = 42; model = 'soma-rp-v1.1'; text_quantization = 'q8_0' } | ConvertTo-Json
  $anim = Invoke-RestMethod -Method Post -Uri http://127.0.0.1:8094/api/generate -ContentType 'application/json' -Body $corpo
  $t0 = Get-Date
  do { Start-Sleep 10; $estado = (Invoke-RestMethod http://127.0.0.1:8094/api/animations | ForEach-Object { $_ } | Where-Object { $_.id -eq $anim.id }).status; Write-Host "  teste: $estado ($([int]((Get-Date) - $t0).TotalSeconds) s)" }
  while ($estado -notin @('ready', 'failed') -and ((Get-Date) - $t0).TotalMinutes -lt 40)
  if ($estado -ne 'ready') {
    $erro = (Get-Content (Join-Path $repo "demo-output\$($anim.id).json") -Raw | ConvertFrom-Json).error
    throw "A animação de teste não terminou (estado: $estado, $erro). Veja a janela do demo."
  }
  $glb = Join-Path $repo "demo-output\$($anim.id)\animation.glb"
  Write-Host "animation.glb de teste: $glb" -ForegroundColor Green

  Etapa '7. Projeto Three.js (three-demo)'
  $tres = Join-Path $base 'three-demo'
  New-Item -ItemType Directory -Force (Join-Path $tres 'public') | Out-Null
  Copy-Item $glb (Join-Path $tres 'public\animation.glb') -Force
  Push-Location $tres; npm install; Pop-Location

  Etapa '8. Resumo'
  $resumo = @"
kimodo.cpp instalado em $(Get-Date -Format 'dd/MM/yyyy HH:mm')
Sistema: $($so.Caption) | RAM $ram GB | GPU: $nomes ($fab) | compilado com: $backend
Instalado agora: $(if ($instalado) { $instalado -join ', ' } else { 'nada (tudo já estava instalado)' })
Repositório: $repo
Modelos: $motion ; $texto
Gerador: $gen
Animação de teste: $glb
Demo (navegador): powershell -ExecutionPolicy Bypass -File "$base\iniciar-demo.ps1"  ->  http://localhost:8094
Nova animação por texto: powershell -ExecutionPolicy Bypass -File "$base\gerar-animacao.ps1" -Texto "a person jumping" -Quadros 120
Visualizador Three.js: cd "$tres"; npm run dev   (troque public\animation.glb por outra animação)
"@
  $resumo | Set-Content -Encoding UTF8 (Join-Path $base 'RESUMO.txt')
  Write-Host $resumo -ForegroundColor Green
  Start-Process powershell -ArgumentList @('-NoExit', '-Command', "Set-Location '$tres'; npm run dev -- --open")
} catch {
  Write-Host "`nERRO: $($_.Exception.Message)" -ForegroundColor Red
  "ERRO: $($_.Exception.Message)" | Set-Content -Encoding UTF8 (Join-Path $base 'RESUMO.txt')
} finally {
  Stop-Transcript | Out-Null
  Read-Host 'Pronto. Aperte Enter para fechar'
}
