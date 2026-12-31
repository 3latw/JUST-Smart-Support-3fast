@echo off
setlocal
title JUST Smart Support - Stop Docker + Ollama
pushd "%~dp0" || exit /b 1
docker compose -p just-support-ai -f docker-compose.ollama.yml down
if errorlevel 1 (
    echo Could not stop the containers. Ensure Docker Desktop is running and try again.
    pause
    popd
    exit /b 1
)
echo JUST Smart Support Docker containers stopped.
echo Saved demo tickets and the downloaded model are retained.
echo Other Docker projects and Windows Ollama have not been stopped.
pause
popd
exit /b 0
