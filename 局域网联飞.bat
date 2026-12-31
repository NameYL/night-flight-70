@echo off
setlocal EnableExtensions DisableDelayedExpansion
cd /d "%~dp0"
if not exist "game\NightFlight70.html" goto missing
if not exist "lan.py" goto missing
if not exist "localwifi.py" goto missing
py -3 -B -c "import sys;sys.exit(sys.version_info < (3,9))" >nul 2>&1
if not errorlevel 1 goto launcher
python -B -c "import sys;sys.exit(sys.version_info < (3,9))" >nul 2>&1
if errorlevel 1 goto required
python -B -u lan.py
goto finished

:launcher
py -3 -B -u lan.py
goto finished

:missing
echo Extract the ENTIRE local ZIP to one folder before opening a LAN room.
pause
exit /b 1

:required
echo Python 3.9 or newer is needed only to HOST a room.
echo To join a friend's room, scan their code or use the room link.
echo For offline solo play, open Play-NightFlight70.bat.
pause
exit /b 1

:finished
pause
