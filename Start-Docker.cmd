@echo off
setlocal
title JUST Smart Support - Docker + Ollama
pushd "%~dp0" || exit /b 1
echo Starting the separate Docker + Ollama demonstration.
echo Website: http://127.0.0.1:3001/
echo Leave the original Start-JUST.cmd closed for best performance.
echo.

docker compose version >nul 2>&1
if errorlevel 1 goto missing
docker info >nul 2>&1
if not errorlevel 1 goto engine_ready
echo Waiting for Docker Desktop to start...
if exist "%ProgramFiles%\Docker\Docker\Docker Desktop.exe" start "" "%ProgramFiles%\Docker\Docker\Docker Desktop.exe"
for /L %%I in (1,1,60) do (
    docker info >nul 2>&1
    if not errorlevel 1 goto engine_ready
    timeout /t 2 /nobreak >nul
)
echo Docker did not become ready. Open Docker Desktop and wait until the engine is running.
goto failure

:engine_ready
set "DOCKER_OS="
for /f "delims=" %%O in ('docker version --format "{{.Server.Os}}" 2^>nul') do set "DOCKER_OS=%%O"
if not defined DOCKER_OS (
    echo Could not determine the Docker server OS. Check the output below:
    docker version
    goto failure
)
echo Docker server OS: %DOCKER_OS%
if /i not "%DOCKER_OS%"=="linux" (
    echo Switch Docker Desktop to Linux containers and try again.
    goto failure
)
echo First start downloads Docker images and the 1.5B model; allow time and disk space.
echo The local Windows Ollama installation is not used in this mode.
docker compose -p just-support-ai -f docker-compose.ollama.yml up --build -d --wait --wait-timeout 1800
if errorlevel 1 goto compose_failed
docker compose -p just-support-ai -f docker-compose.ollama.yml ps
echo.
echo Ready: app and Ollama are running in Docker.
echo Open http://127.0.0.1:3001/
start "" "http://127.0.0.1:3001/"
echo.
echo To stop this demonstration, run Stop-Docker.cmd.
echo Closing this window does NOT stop the separate containers.
pause
popd
exit /b 0

:compose_failed
echo Startup failed. Check the messages above, Docker Desktop and internet.
docker compose -p just-support-ai -f docker-compose.ollama.yml ps -a
docker compose -p just-support-ai -f docker-compose.ollama.yml logs --tail 30
echo Use Stop-Docker.cmd to stop any containers left from this attempt.
goto failure

:missing
echo Docker Desktop with Docker Compose v2 is required.
echo Install Docker Desktop, start it, and try again.
start "" "https://www.docker.com/products/docker-desktop/"
:failure
pause
popd
exit /b 1
