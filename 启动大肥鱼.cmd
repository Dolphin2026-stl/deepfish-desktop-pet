@echo off
setlocal EnableExtensions
for %%I in ("%~dp0.") do set "PROJECT_DIR=%%~fI"
set "ELECTRON_EXE=%PROJECT_DIR%\node_modules\electron\dist\electron.exe"
cd /d "%PROJECT_DIR%"
if /I "%DEEPFISH_LAUNCHER_DRY_RUN%"=="1" (echo PROJECT_DIR=%PROJECT_DIR%& echo ELECTRON_EXE=%ELECTRON_EXE%& exit /b 0)
if not exist "%ELECTRON_EXE%" (
  where npm.cmd >nul 2>nul
  if errorlevel 1 (echo Node.js and npm were not found. Install Node.js 20 or newer first.& pause& exit /b 1)
  echo Installing DeepFish Pet dependencies. This can take a few minutes...
  call npm.cmd install --include=dev
  if errorlevel 1 (echo Dependency installation failed.& pause& exit /b 1)
)
if not exist "%ELECTRON_EXE%" (echo Electron was not installed correctly.& pause& exit /b 1)
call "%ELECTRON_EXE%" "%PROJECT_DIR%"
set "EXIT_CODE=%ERRORLEVEL%"
endlocal & exit /b %EXIT_CODE%
