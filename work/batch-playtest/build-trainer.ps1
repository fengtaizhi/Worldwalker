$ErrorActionPreference = 'Stop'
$projectRoot = (Resolve-Path (Join-Path $PSScriptRoot '../..')).Path
$stage = Join-Path $projectRoot 'work/trainer-app-v2/payload'
$archive = Join-Path $projectRoot 'work/trainer-app-v2/payload.zip'
$release = Join-Path $projectRoot 'outputs/Worldwalker-AI训练器-v2.exe'
New-Item -ItemType Directory -Force -Path $stage,(Join-Path $stage 'scripts'),(Join-Path $stage 'initial'),(Join-Path $stage 'initial-fixed'),(Join-Path $stage 'pve/scripts'),(Join-Path $stage 'adventure') | Out-Null
Copy-Item -LiteralPath (Get-Command node).Source -Destination (Join-Path $stage 'node.exe')
Copy-Item -LiteralPath (Join-Path $projectRoot 'outputs/Worldwalker训练数据/运行环境-v1/game.html') -Destination (Join-Path $stage 'game.html')
$scripts = 'train-fixed-combat.cjs','fixed-combat.cjs','training-workers.cjs','training-environment.cjs','learned-policy.cjs','player.cjs','policy.cjs','draft.cjs','report.cjs','telemetry.cjs','zero-draft.cjs'
foreach ($file in $scripts) { Copy-Item -LiteralPath (Join-Path $PSScriptRoot $file) -Destination (Join-Path $stage "scripts/$file") }
Get-ChildItem -LiteralPath (Join-Path $projectRoot 'outputs/Worldwalker训练数据/运行环境-v1/scripts') -Filter '*.cjs' | Copy-Item -Destination (Join-Path $stage 'pve/scripts')
Copy-Item -LiteralPath (Join-Path $projectRoot 'work/adventure/duel-presets.json') -Destination (Join-Path $stage 'adventure/duel-presets.json')
foreach ($file in 'checkpoint.json','model.json','learning-curve.json','summary.json','evaluation.json','report.html') {
    Copy-Item -LiteralPath (Join-Path $projectRoot "outputs/Worldwalker训练数据/训练记录/$file") -Destination (Join-Path $stage "initial/$file")
}
Get-ChildItem -LiteralPath (Join-Path $projectRoot 'outputs/PvE-固定卡组战斗训练-v2') -File | Where-Object { $_.Name -like '*-checkpoint.json' -or $_.Name -like '*-model.json' -or $_.Name -in @('comparison.json','summary.json','decks.json','report.html') } | Copy-Item -Destination (Join-Path $stage 'initial-fixed')
Add-Type -AssemblyName System.IO.Compression.FileSystem
if (Test-Path -LiteralPath $archive) { Remove-Item -LiteralPath $archive }
[System.IO.Compression.ZipFile]::CreateFromDirectory($stage, $archive, [System.IO.Compression.CompressionLevel]::Optimal, $false)
$compiler = Join-Path $env:WINDIR 'Microsoft.NET/Framework64/v4.0.30319/csc.exe'
& $compiler /nologo /target:winexe /platform:x64 /codepage:65001 /optimize+ "/out:$release" "/resource:$archive,payload.zip" /reference:System.Windows.Forms.dll /reference:System.Drawing.dll /reference:System.IO.Compression.dll /reference:System.IO.Compression.FileSystem.dll (Join-Path $PSScriptRoot 'trainer-app.cs')
if ($LASTEXITCODE -ne 0) { throw 'Trainer compilation failed' }
Get-Item -LiteralPath $release | Select-Object Name,Length
