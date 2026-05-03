$ErrorActionPreference = "Stop"

$ModelRepo = "qanastek/whisper-tiny-french-cased"
$SourceDir = ".\models\whisper-tiny-french-cased"
$OnnxDir   = ".\assets\models\whisper-tiny-french-cased-onnx"

function Write-Info($msg) {
    Write-Host $msg -ForegroundColor Cyan
}

function Write-Ok($msg) {
    Write-Host $msg -ForegroundColor Green
}

function Write-Err($msg) {
    Write-Host $msg -ForegroundColor Red
}

function Add-PythonScriptsToPath {
    $candidatePaths = @(
        "$HOME\AppData\Roaming\Python\Python313\Scripts",
        "$HOME\AppData\Roaming\Python\Python312\Scripts",
        "$HOME\AppData\Roaming\Python\Python311\Scripts",
        "$HOME\AppData\Roaming\Python\Python310\Scripts",
        "$HOME\AppData\Local\Programs\Python\Python313\Scripts",
        "$HOME\AppData\Local\Programs\Python\Python312\Scripts",
        "$HOME\AppData\Local\Programs\Python\Python311\Scripts",
        "$HOME\AppData\Local\Programs\Python\Python310\Scripts"
    )

    foreach ($p in $candidatePaths) {
        if (Test-Path $p) {
            if (-not ($env:PATH -split ";" | Where-Object { $_ -eq $p })) {
                $env:PATH += ";$p"
            }
        }
    }
}

Write-Info "Checking Python..."
try {
    py --version
} catch {
    Write-Err "Python is not available via 'py'. Install Python first."
    exit 1
}

Write-Info "Checking hf command..."
$hf = Get-Command hf -ErrorAction SilentlyContinue

if (-not $hf) {
    Write-Info "hf not found. Installing huggingface_hub[cli]..."
    try {
        py -m pip install --user -U "huggingface_hub[cli]"
    }
    catch {
        Write-Err "Installation of huggingface_hub[cli] failed."
        exit 1
    }

    Add-PythonScriptsToPath
    $hf = Get-Command hf -ErrorAction SilentlyContinue
}

if (-not $hf) {
    Write-Err "hf is still not available after installation."
    exit 1
}

Write-Ok ("hf detected at: " + $hf.Source)

Write-Info "Installing export dependencies..."
try {
    py -m pip install --user -U transformers optimum onnx onnxruntime torch
}
catch {
    Write-Err "Failed to install Python export dependencies."
    exit 1
}

if (-not (Test-Path $SourceDir)) {
    New-Item -ItemType Directory -Force -Path $SourceDir | Out-Null
}

if (-not (Test-Path $OnnxDir)) {
    New-Item -ItemType Directory -Force -Path $OnnxDir | Out-Null
}

Write-Info ("Downloading source model: " + $ModelRepo)
try {
    hf download $ModelRepo --local-dir $SourceDir
}
catch {
    Write-Err ("Download failed: " + $_.Exception.Message)
    exit 1
}

Write-Ok "Source model downloaded."

Write-Info "Exporting model to ONNX..."
try {
    py -m optimum.exporters.onnx `
        --model $SourceDir `
        --task automatic-speech-recognition `
        $OnnxDir
}
catch {
    Write-Err ("ONNX export failed: " + $_.Exception.Message)
    exit 1
}

Write-Ok "ONNX export finished."

Write-Info "Exported files:"
Get-ChildItem -Force $OnnxDir | Select-Object Name, Length, Mode