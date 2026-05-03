# Télécharge whisper-small-cv11-french-ONNX depuis Hugging Face
# Exécute : .\download-whisper.ps1

$ErrorActionPreference = "Stop"

$ModelRepo  = "onnx-community/whisper-small-cv11-french-ONNX"
$LocalDir   = ".\assets\models\whisper-onnx"

# Vérifie si hf est déjà accessible
$hf = Get-Command hf -ErrorAction SilentlyContinue
if (-not $hf) {
    Write-Host "❌ hf n'est pas installé. Installation de huggingface_hub..."

    try {
        py -m pip install --user -U "huggingface_hub[cli]"
    } catch {
        Write-Host "❌ Echec de l'installation de huggingface_hub." -ForegroundColor Red
        Write-Host "Assure‑toi que Python 3.x est installé et en PATH."
        Write-Host "Puis relance ce script."
        exit 1
    }
}

# Ajoute le probable dossier d'exécutables Python au PATH
$UserScripts = "$HOME\AppData\Roaming\Python\Python313\Scripts"
$SystemScripts = "$HOME\AppData\Local\Programs\Python\Python313\Scripts"
$PathAdded = $false

if (Test-Path -Path $UserScripts) {
    $env:PATH += ";$UserScripts"
    $PathAdded = $true
}

if (-not $PathAdded -and (Test-Path -Path $SystemScripts)) {
    $env:PATH += ";$SystemScripts"
    $PathAdded = $true
}

$hf = Get-Command hf -ErrorAction SilentlyContinue
if (-not $hf) {
    Write-Host "❌ hf reste introuvable après installation." -ForegroundColor Red
    Write-Host "Vérifie le chemin de Python (py --version) puis relance le script."
    exit 1
}

# Crée le dossier de destination
New-Item -ItemType Directory -Force -Path $LocalDir | Out-Null

# Télécharge le modèle
Write-Host "🚀 Téléchargement du modèle : $ModelRepo" -ForegroundColor Green
try {
    hf download $ModelRepo --local-dir $LocalDir
} catch {
    Write-Host "❌ Erreur lors du téléchargement : $($_.Exception.Message)" -ForegroundColor Red
    Write-Host "Peut‑être un problème de réseau ou de connexion à Hugging Face."
    exit 1
}

Write-Host "✅ Téléchargement terminé dans $LocalDir" -ForegroundColor Green