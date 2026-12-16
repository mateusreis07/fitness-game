# Roda tools/arte/preparar.py no Blender (sem abrir janela).
# Uso: npm run arte            -> processa arte/bruto
#      npm run arte:exemplo    -> gera modelos provisórios em arte/exemplo e processa essa pasta
param([string]$Entrada = "arte/bruto", [switch]$Exemplo)

$ErrorActionPreference = 'Stop'
$raiz = Resolve-Path (Join-Path $PSScriptRoot '..\..')

function Find-Blender {
  if ($env:BLENDER -and (Test-Path $env:BLENDER)) { return $env:BLENDER }
  $cmd = Get-Command blender -ErrorAction SilentlyContinue
  if ($cmd) { return $cmd.Source }
  $locais = @("$env:LOCALAPPDATA\Programs\Blender", "C:\Program Files\Blender Foundation")
  foreach ($l in $locais) {
    if (Test-Path $l) {
      $exe = Get-ChildItem $l -Recurse -Filter blender.exe -ErrorAction SilentlyContinue | Sort-Object FullName -Descending | Select-Object -First 1
      if ($exe) { return $exe.FullName }
    }
  }
  throw "Blender não encontrado. Instale o Blender ou defina a variável BLENDER com o caminho do blender.exe."
}

$blender = Find-Blender
Write-Host "Blender: $blender"
# o Blender escreve avisos no stderr; não devem interromper o script
$ErrorActionPreference = "Continue"

if ($Exemplo) {
  $Entrada = "arte/exemplo"
  & $blender -b --factory-startup -P (Join-Path $PSScriptRoot 'gerar_provisorios.py') -- --saida (Join-Path $raiz $Entrada) 2>&1 | Where-Object { $_ -match '^\[provisorio\]|Error|Traceback' }
}

& $blender -b --factory-startup -P (Join-Path $PSScriptRoot 'preparar.py') -- --raiz $raiz --entrada $Entrada 2>&1 | Where-Object { $_ -match '^\[arte\]|Error|Traceback|^\s+File|Exception' }
exit $LASTEXITCODE
