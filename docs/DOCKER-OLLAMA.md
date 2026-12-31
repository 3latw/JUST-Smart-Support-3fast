# Docker + Ollama: full local demonstration

This optional GP2 setup puts the web application and Ollama in separate Linux containers. The original Windows launcher, the existing Docker Compose file and the application code remain unchanged. This is a separate demonstration configuration with synthetic accounts, not public hosting.

## Windows (one-click)

1. Install [Docker Desktop](https://www.docker.com/products/docker-desktop/) with the WSL 2/Linux-container backend. Open Docker Desktop and wait until the engine is running. [Windows requirements](https://docs.docker.com/desktop/setup/install/windows-install/).
2. Download and extract the repository. Stop any earlier local demo to avoid unnecessary CPU/memory use.
3. Double-click **Start-Docker.cmd**. The launcher checks Docker, attempts to open Docker Desktop if needed, and runs the separate Compose configuration. The first run needs internet, several GB of downloads and additional disk space. Later runs reuse the local model and database volumes; the already-installed Windows Ollama model is not shared with Docker.
4. Wait for readiness and open **http://127.0.0.1:3001/** if the browser did not open. Use synthetic demo accounts from [DEMO-ACCOUNTS.md](DEMO-ACCOUNTS.md).
5. Ask an unfamiliar programming question, e.g. "Explain the purpose of a base case in C++ recursion in two sentences." A generated answer will show the Local Ollama label. Built-in guides and fallback responses do not prove model inference.
6. Run **Stop-Docker.cmd** to stop both containers. Closing the browser or launcher alone does not stop them. Docker Desktop itself can be quit afterward; other Docker projects and Windows Ollama are not stopped by this script.

Neither Node.js nor Ollama needs to be installed separately on Windows for this mode. CPU inference uses the lightweight qwen2.5:1.5b model, with three requested inference threads and a two-minute keep-alive. On low-power laptops the direct Windows launcher may be faster because it avoids the Docker Desktop VM. Do not run both demonstration modes at the same time unless you have enough resources.

## Command-line equivalent

From the project folder:

```sh
docker compose -p just-support-ai -f docker-compose.ollama.yml up --build -d --wait --wait-timeout 1800
docker compose -p just-support-ai -f docker-compose.ollama.yml ps
docker compose -p just-support-ai -f docker-compose.ollama.yml exec -T ollama ollama list
docker compose -p just-support-ai -f docker-compose.ollama.yml exec -T ollama ollama ps
docker compose -p just-support-ai -f docker-compose.ollama.yml down
```

The app is reachable only on loopback port 3001. The model service is reachable by the app at `http://ollama:11434` inside the Compose network, not published on Windows port 11434. Ollama is pinned to version 0.40.26; the Compose initializer checks whether the 1.5B model is already installed before pulling it. The model volume and demo database volume are independent of the direct Windows version, so existing local tickets are not automatically imported. Stopping without `-v` keeps both volumes.

## Verification

The separate [Docker + Ollama integration workflow](https://github.com/3latw/JUST-Smart-Support-3fast/actions/workflows/docker-ollama.yml) builds and boots both containers, checks app-to-Ollama networking, checks the actual model, logs in with a synthetic student, and requires the app to return `mode: local-ai` with nonempty generated text. Its downloadable JSON artifact records the outcome and response latency. A green run confirms that tested Linux-container integration; it does not establish a Windows laptop's response speed or comprehensive answer accuracy.

For manual integration checking from a Node.js 24+ shell after startup:

```sh
node scripts/docker-ollama-smoke.mjs
```

The existing direct launcher and the earlier Docker-only tests are separate evidence. See the [official Ollama Docker guide](https://docs.ollama.com/docker) and [Docker Compose startup order](https://docs.docker.com/compose/how-tos/startup-order/).
