@echo off
echo Starting AI Travel Planner Development Environment...
echo.

echo Starting Server...
start "Server" cmd /k "cd server && npm run dev"

echo Waiting 3 seconds for server to start...
timeout /t 3 /nobreak > nul

echo Starting Client...
start "Client" cmd /k "cd client && npm start"

echo.
echo Both server and client are starting in separate windows.
echo Server: http://localhost:5000
echo Client: http://localhost:3000
echo.
pause
