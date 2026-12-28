# Running, migration and deployment

## Local evaluation (Windows)

Follow the [step-by-step quick start](../README.md#download-and-run-on-windows-recommended).

Requirements for the complete AI demonstration:

- A compatible Windows computer; see the [official Ollama Windows requirements](https://docs.ollama.com/windows).
- [Node.js 24.x LTS](https://nodejs.org/en/download) recommended (project minimum: Node.js 24).
- [Ollama for Windows](https://ollama.com/download/windows) with a working local API and the installed model `qwen2.5:1.5b`. The exact Ollama application version need not match the developer's version; compatibility with the model and APIs is required. No exact minimum Ollama version has been established by this project.
- Extract the [project ZIP](https://github.com/3latw/JUST-Smart-Support-3fast/archive/refs/heads/main.zip). Work inside the extracted folder.

In a new CMD window verify the installations and pull the model once:

```cmd
node --version
ollama --version
ollama pull qwen2.5:1.5b
ollama list
```

Double-click `Start-JUST.cmd` from the project folder (or run `Start-JUST.cmd` in CMD while in that folder). The launcher checks `/api/tags`, starts the local Ollama service if needed, and checks that the configured model exists. It does not automatically download a missing model. It opens the website at [http://127.0.0.1:3000/](http://127.0.0.1:3000/). No `.env` is needed for the default demo. No npm dependency installation, separate database server or Python process is required for local SQLite demo mode; the trained classifier artifact is included.

### Verify local Ollama

1. Check that `ollama list` includes `qwen2.5:1.5b`.
2. Check that the launcher prints `Ollama is ready with qwen2.5:1.5b.` (service reachable and model installed).
3. Optionally test the model directly using `ollama run qwen2.5:1.5b "Explain a pointer in C++ in two sentences."`
4. Sign in as a demo student, ask the university assistant a programming question, and wait for the reply. Run `ollama ps` while generation is in progress or soon afterward to see whether the model is loaded and whether inference uses CPU or GPU. A loaded model is not proof that every assistant reply used Ollama; some verified answers are returned directly and model failures can trigger fallback.

Use the [Ollama CLI reference](https://docs.ollama.com/cli) for command details.

### Common issues

| Symptom | What to do |
| --- | --- |
| `node` or `ollama` is not recognized | Install the missing program, then close and reopen CMD so it picks up the updated PATH. |
| Model missing | Run `ollama pull qwen2.5:1.5b`, then restart the original app terminal. |
| Cannot reach Ollama / timeout | Open Ollama from Start, or run `ollama serve` in a separate CMD if the service is not already running. Check `curl.exe http://127.0.0.1:11434/api/tags` and relaunch the website. If the launcher reports it is continuing without Ollama, the AI is disabled for that launch; the SVM and fallback remain available. |
| Port 3000 occupied or older version running | Stop the earlier app using Ctrl+C in its own terminal, then run this version's launcher. |
| `.env not found` or SQLite experimental warning | The default demo does not need an .env file; these messages alone are not startup failures. Check the listening message and the website. |
| Slow AI response | The first query may load the model. CPU-only inference is slower than supported GPU inference. The default is the lightweight 1.5B model, three inference threads and a two-minute keep-alive; limiting threads further may reduce contention but increase latency. |
| Browser shows Failed to fetch after stopping | The tab can retain the frontend after the backend shuts down. Close or refresh the tab, or restart the website. |

### Manual startup and stopping

For manual startup, first ensure the Ollama service is running if you want local AI. In CMD inside the extracted project folder run:

```cmd
npm start
```

This starts the web server but does not run the Windows launcher's Ollama readiness checks or open the browser automatically. To intentionally run without Ollama, use `set OLLAMA_MODEL=off` and then `npm start` in the same CMD session. For persistent local settings copy `.env.example` to `.env` and edit it; do not commit private configuration.

To stop the website, press Ctrl+C in the app's original terminal. Run `ollama stop qwen2.5:1.5b` to unload the model from memory. Ollama can remain running in the background: quit its Windows tray application (or stop the separate `ollama serve` terminal if you started it yourself) if you want to stop the service as well.

Default address: http://127.0.0.1:3000. Use `HOST` and `PORT` to adjust server binding when starting manually. Local SQLite data live in `data/support.sqlite`, excluded from Git. To upgrade an existing copy without losing accounts or tickets, stop the application and back up its entire `data` directory. Extract the new ZIP into a separate folder and copy that backed-up directory into it before starting. Keep the original backup private.

## Database migration

Startup creates missing tables and applies GP1 → GP2 compatibility changes. It records schema versions in `schema_versions`.

- `course` → `academic`, `account` → `technical`, `schedule` → `scheduling`.
- Priority `normal` → `medium`.
- Existing staff and appointment department aliases map to the new department IDs.
- Each historical ticket receives independent department/SLA metadata and a migration event. The earliest stored staff reply is used as the legacy first-response estimate; old closed time is inferred from `updated_at`. These estimates are explicitly marked in history and do not recreate missing GP1 events.
- Historical student-affairs cases can concern finance/facilities; staff should review and transfer them. No automatic relabeling fabricates that distinction.
- Additive request-group metadata preserves earlier FAQ feedback while supporting distinct recommendation-request counts.

Back up an existing database before first upgrade. For local SQLite, stop the app, then copy the entire `data` directory to a private location outside the checkout. Do not copy a live database and omit its WAL. For PostgreSQL use your normal tested database backup procedure before upgrading.

Rollback means restoring the backed-up database and matching application version together. GP2 category/department changes are not safely undone by dropping new tables. The original GP1 repository is preserved.

## PostgreSQL

```sh
npm ci
```

Set `DATABASE_URL` to a new private PostgreSQL database. The optional `pg` dependency is pinned through `package-lock.json`. Both adapters use parameterized SQL. Transactions use a single checked-out PostgreSQL client and serialize local SQLite operations; failed ticket/incident operations roll back together. CI exercises SQLite and PostgreSQL separately.

## Docker

```sh
docker compose up --build
```

The local demo binds port 3000 to loopback and persists SQLite in a named volume. The image includes Poppler for PDF extraction and the trained JSON model. Training is performed outside the runtime image. Never expose the demo publicly.

## Production configuration

Use a fresh database without demo accounts. Set `NODE_ENV=production`, `DEMO_MODE=false`, `COOKIE_SECURE=true`, and initial `ADMIN_EMAIL` / `ADMIN_PASSWORD`. Configure the institution's approved email domain through `UNIVERSITY_DOMAIN` after confirming it. Keep secrets in deployment environment configuration, never Git or tickets.

Serve behind HTTPS and forward the original Host correctly so origin checks work. Set `RESEND_API_KEY` and `EMAIL_FROM` for verification, recovery and update emails. The app uses only generic email notifications; private ticket content remains in the portal. Verify sender/domain configuration and real delivery before admitting users.

An admin must configure the actual authorized departments and create their staff. Academic tickets use the category-to-department mapping without an additional student field. Administrators can access every department, including medical and counseling; staff remain limited to their assigned department. Demo FAQ seeds are loaded only in demo mode; production admins add and approve their official public content.

Run one application instance with its periodic scheduler for this GP2 prototype. SLA scans run at startup and every minute, consider first human response and resolution separately, and write unique durable job keys to prevent repeated in-system reminders/escalations after restart. Overdue tickets from every department escalate to administrators. Reminder recipients include administrators and the currently assigned department staff. Agree a staffed supervisory workflow for these departments before real intake.

The email outbox retries pending generic notifications up to five times. Inspect `mail_outbox` for exhausted attempts and verify provider delivery; a provider delivery followed by a process crash before marking `sent` may result in a repeated email. This prototype does not claim exactly-once external mail delivery or a distributed scheduler across replicas.

SLA policy edits apply to new tickets, reopen cycles and subsequent priority adjustments. Existing stored deadlines do not silently change. Initial values are demonstration policies, not university commitments: critical response 30 minutes, high 120, medium 480, low 1,440; resolution limits 240/1,440/2,880/10,080 minutes. The reminder fraction starts at 80%.

## Data and content before field use

Collect consented non-identifying student examples through the research form, review them and evaluate the classifier independently. Do not train on private tickets automatically. Keep raw examples and production backups private. Confirm attachment moderation/scanning, retention/backup policy, authorized staff and real university operational procedures with the project supervisor. The application provides no diagnosis or automated emergency triage.

The supplied configuration and tests establish a runnable GP2 prototype. Institutional approval, real student research, mail sender configuration and production operating policy are external work, not results the software can manufacture.
