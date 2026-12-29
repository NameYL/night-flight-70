@echo off
setlocal EnableExtensions DisableDelayedExpansion
if not exist "%~dp0game\NightFlight70.html" goto missing
start "" "%~dp0game\NightFlight70.html"
if errorlevel 1 goto failed
exit /b 0

:missing
echo Game file missing. Extract the entire ZIP before playing.
goto help

:failed
echo Could not open the default browser.

:help
echo Open game\NightFlight70.html directly in Microsoft Edge or Google Chrome.
pause
exit /b 1
