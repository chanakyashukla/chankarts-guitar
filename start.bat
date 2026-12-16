@echo off
REM ===============================================
REM  ChankArts Guitar — local launcher (Windows)
REM  Double-click this file to start the app.
REM ===============================================
cd /d "%~dp0"
set PORT=8173

echo.
echo   ===============================================
echo      CHANKARTS GUITAR - starting local server
echo   ===============================================
echo.

where python >nul 2>nul
if %errorlevel%==0 (
  start "" http://localhost:%PORT%
  python -m http.server %PORT%
) else (
  where py >nul 2>nul
  if %errorlevel%==0 (
    start "" http://localhost:%PORT%
    py -m http.server %PORT%
  ) else (
    echo   Python not found. Just open index.html in Chrome.
    pause
  )
)
