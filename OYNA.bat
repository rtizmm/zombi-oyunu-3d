@echo off
title SIGINAK 3D: Olu Gecesi - Yerel Sunucu
cd /d "%~dp0"
echo ============================================
echo   SIGINAK 3D: Olu Gecesi (Local 3D FPS)
echo   Sunucu baslatiliyor: http://localhost:8780
echo ============================================
start "" "http://localhost:8780"
python -m http.server 8780
if errorlevel 1 (
    npx --yes serve -l 8780 .
)
pause
