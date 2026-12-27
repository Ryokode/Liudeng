@echo off
setlocal DisableDelayedExpansion
set "FILE=%~dp0Liudeng.html"
if not exist "%FILE%" (
  echo Please extract the complete archive before opening.
  pause
  exit /b 1
)
set "EDGE=%ProgramFiles(x86)%\Microsoft\Edge\Application\msedge.exe"
if not exist "%EDGE%" set "EDGE=%ProgramFiles%\Microsoft\Edge\Application\msedge.exe"
if not exist "%EDGE%" set "EDGE=%LocalAppData%\Microsoft\Edge\Application\msedge.exe"
if exist "%EDGE%" (
  start "" "%EDGE%" --app="file:///%FILE:\=/%"
) else (
  start "" "%FILE%"
)
endlocal
