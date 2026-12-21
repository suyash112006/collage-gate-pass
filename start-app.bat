@echo off
title Smart College Gate Pass - Local Server
cd /d "d:\project\collage gate pass app"

echo Starting Smart College Gate Pass...

:: Check if port 3000 is already listening
powershell -NoProfile -Command "try { $c = New-Object Net.Sockets.TcpClient('localhost', 3000); $c.Close(); exit 0 } catch { exit 1 }"
if %errorlevel%==0 (
  echo Server is already running on http://localhost:3000
  start "" "http://localhost:3000/student/login"
  exit /b 0
)

:: Start Next.js dev server in a dedicated window
start "Gate Pass Dev Server" /d "d:\project\collage gate pass app" cmd /k "npm run dev"

:: Wait until http://localhost:3000 responds (up to 30 seconds)
echo Waiting for server to start...
powershell -NoProfile -Command "$ready = $false; for ($i = 0; $i -lt 30; $i++) { try { $r = Invoke-WebRequest -Uri 'http://localhost:3000' -UseBasicParsing -TimeoutSec 2; if ($r.StatusCode -eq 200) { $ready = $true; break } } catch {}; Start-Sleep -Seconds 1 }; if ($ready) { exit 0 } else { exit 1 }"

echo Opening browser...
start "" "http://localhost:3000/student/login"
exit /b 0
