# Smart University Helpdesk System with Intelligent Ticket Management and Automated Student Support

JUST Smart Support is our GP2 student prototype for Jordan University of Science and Technology. Students can ask questions, submit tickets and follow replies. Staff can manage tickets and common problems. It is not an official university service.

## Download and run on Windows (recommended)

Use these steps on a new computer to run the demo. You do not need a cloud account, API key, Python, a separate database server or `npm install`.

### 1. Download the project

- [Download JUST-Smart-Support-3fast as a ZIP](https://github.com/3latw/JUST-Smart-Support-3fast/archive/refs/heads/main.zip) (or select **Code → Download ZIP** on GitHub).
- Extract the ZIP into a normal folder. Open the extracted folder containing `Start-JUST.cmd`. Do not run it from inside the ZIP.

### 2. Install Node.js

- Download the Windows installer (.msi) from [the official Node.js website](https://nodejs.org/en/download). Choose Node.js **24.x LTS** (recommended); the project requires Node.js 24 or newer.
- Run the installer with the default options. Open a new Command Prompt (CMD) and verify:

```cmd
node --version
```

### 3. Install Ollama and download the local AI model

- Download and install [Ollama for Windows](https://ollama.com/download/windows). If it is already installed and compatible with the model and local API, you do not need to reinstall the same version as the developer.
- Open Ollama from the Start menu if it is not already running. In a new CMD window run:

```cmd
ollama --version
ollama pull qwen2.5:1.5b
ollama list
```

Wait until the model download finishes successfully and check that `qwen2.5:1.5b` appears in the list. Internet access is needed for the initial downloads; the model runs locally afterward. The older `qwen2.5-coder:3b` model is not required. See the [model page](https://ollama.com/library/qwen2.5:1.5b) and [Windows installation guide](https://docs.ollama.com/windows).

### 4. Start the website

Double-click **`Start-JUST.cmd`**. The launcher checks Ollama, starts its local service if necessary, selects the installed 1.5B model, starts the application and opens the browser. It does not download missing models automatically.

Expected terminal messages:

```text
Ollama is ready with qwen2.5:1.5b.
JUST Smart Support listening on port 3000 (demo)
Open http://127.0.0.1:3000/
```

Keep the terminal open and visit [http://127.0.0.1:3000/](http://127.0.0.1:3000/) if the browser does not open. Sign in with a demo account listed below and try the university assistant. The first AI response may take longer because the model is loaded on demand. If Ollama is unavailable, the website can still start using the SVM classifier, built-in answers and rule-based priority.

### 5. Stop or troubleshoot

Press **Ctrl+C** in the app's original terminal to stop the website. To release the AI model from memory, run `ollama stop qwen2.5:1.5b` in CMD; quit the Ollama tray application if you also want to stop its background service. Closing the browser alone does not stop the server.

For troubleshooting, compatibility, a manual CLI start, and database backup/upgrade instructions, see [Running, migration and deployment](docs/DEPLOYMENT.md).

### تعليمات سريعة بالعربي

1. نزّل [ملف المشروع ZIP](https://github.com/3latw/JUST-Smart-Support-3fast/archive/refs/heads/main.zip) وفك الضغط.
2. ثبّت [Node.js 24 LTS](https://nodejs.org/en/download) و[Ollama](https://ollama.com/download/windows) إذا مش مثبتين عندك.
3. افتح CMD واكتب `ollama pull qwen2.5:1.5b` وانتظر اكتمال التنزيل. تأكد باستخدام `ollama list`.
4. افتح مجلد المشروع واضغط مرتين على `Start-JUST.cmd`. افتح [الموقع المحلي](http://127.0.0.1:3000/) إذا ما فتح تلقائياً.
5. ظهور `Ollama is ready with qwen2.5:1.5b.` يعني أن الخدمة والموديل جاهزان. لا يلزم نفس إصدار Ollama بالضبط إذا كان الإصدار متوافقاً، لكن الموديل مطلوب لردود الذكاء الاصطناعي.
6. لإيقاف الموقع اضغط Ctrl+C في نافذة تشغيل المشروع، ولإيقاف الموديل اكتب `ollama stop qwen2.5:1.5b` في CMD.

## Authentication (GP2 final)

When a user signs in, the server creates a signed JWT that expires and stores it in an HttpOnly cookie. The server checks the user's current role and ticket ownership on each request. Signing out or resetting the password revokes the token. Existing tickets and scrypt password hashes are kept. Sign in again after an update. The demo works without setting a secret; a production system needs a strong private `JWT_SECRET` (see [deployment](docs/DEPLOYMENT.md)).

## Local AI configuration

The ticket classifier combines Arabic/English keywords and signals with the trained SVM. Ticket similarity and classification work even without Ollama. For known university questions and basic C++ lessons, the assistant can return saved, checked answers and show the source. Other programming questions can use Ollama, which can still make mistakes. Ollama runs locally for richer assistant answers and automatic priority assessment. SQLite demo mode requires no npm package installation. The CPU-friendly default uses three inference threads, loads the model only on demand, and unloads it after two minutes of inactivity (subject to other Ollama sessions). Override in `.env` with `OLLAMA_NUM_THREAD`, `OLLAMA_KEEP_ALIVE` and `OLLAMA_WARMUP=true` if desired. The smaller default instruction model trades some answer quality for faster CPU inference. Set `OLLAMA_NUM_THREAD=2` for lower CPU contention (possibly slower generation), `OLLAMA_MODEL=off` to disable local AI, or `OLLAMA_MODEL=qwen2.5-coder:3b` to use the previous model if already installed. The assistant streams draft text while generating, then displays a final validated response with sources and routing; the original JSON API and fallback remain available. Windows direct startup is recommended over Docker for local Ollama.

Demo accounts: `student@demo.test`, `admin@demo.test`, `medical@demo.test`, `counseling@demo.test`. Password: `DemoPass123!`. These accounts contain synthetic data; never use them for real deployment. Every default department has its own demo employee account under Demo accounts. Admins can also create independent accounts for additional employees and configure support departments through the UI.

See [all demo employee accounts](docs/DEMO-ACCOUNTS.md). Click a shortcut under **Demo accounts / حسابات العرض التجريبي** to fill the sign-in form. Administrators see all requests; each employee account sees its own department.

## Implemented GP2 functionality

- Eight general categories plus medical/counseling handling, with administrator visibility across all departments.
- Three trained TF-IDF classifier candidates, measured comparison, selected linear SVM integrated into Node.js, and human review on uncertainty or model absence.
- Automatic category suggestion with student confirmation/correction, four context-based Ollama priorities with rule fallback and audit source, audited staff priority override, and department routing.
- Departments independent of categories, staff-scoped access, academic department configuration, reassignment with reason, owner reopening and a complete GP2 event timeline.
- Attachments, authenticated downloads, conversations, SSE notifications, optional email with a persisted delivery queue, searching, sorting and paginated filtering.
- TF-IDF/cosine duplicate suggestions, automatic groups using normalized descriptions and shared issue signals, full descriptions for manual review of unlinked active requests, human-reviewed incident linking, one shared reply for all linked active requests, optional incident-wide closure and student notifications.
- Official-source FAQ management, pre-submission solutions, owner-bound outcome feedback and distinct request-level resolution counts.
- Reviewed university answers with bilingual concepts, spelling tolerance and source links for E-learning, course schedules, complaints, library and campus services. See [knowledge coverage and limits](docs/UNIVERSITY-KNOWLEDGE.md) and the [source inventory](docs/UNIVERSITY-SOURCES.md). Live seats and private student records are not bundled.
- [Official university contact directory](docs/OFFICIAL-CONTACT-DIRECTORY.md): reviewed public professional contact information for 112 staff identities and 12 university offices/contacts; bilingual name lookup, contextual follow-ups and source links, independent of Ollama. The directory is a local snapshot, not a live university-wide roster. Unknown contact details are not guessed.
- Arabic/English greetings and natural social replies, 53 original university/student-life topics, 78 additional source-backed records, academic directories and a [565-question example bank](docs/CAMPUS-QUESTION-BANK.md). Public staff records identify Computer Science professional contacts; other staff details use the official faculty/department directories.
- Priority-based response/resolution deadlines, reminders and escalation from a periodic backend task with durable deduplication.
- Scoped dashboard charts for departments/categories/priorities/status, weekly/monthly trends, latest-cycle response/resolution means, overdue requests, satisfaction, linked duplicates and successful recommendations.
- Optional student research contributions, administrator de-identification/review and CSV export for training.
- Arabic/English responsive interfaces, source-generated database dictionary, ER diagram, API inventory and automated documentation drift checks.

## Tests and experiments

```sh
npm run check
npm run test:gp2
npm run docs
```

Local automated verification and browser observations are recorded in [VERIFICATION.md](docs/VERIFICATION.md). The PDF test needs Poppler. PostgreSQL and Docker have CI jobs; local availability and actual execution are distinguished in the verification record.

The deployed model was trained on **960 synthetic bilingual examples**. The team supplied two de-identified Arabic student-origin batches (60 + 50 examples; team-reported provenance and permission) on 31 December 2026. SVM was selected using validation Macro-F1; held-out synthetic accuracy is 0.8906 and Macro-F1 is 0.8883. These are measured development results, not a claim of real student performance. [Dataset collection and experiment instructions](ml/README.md) explain how to collect and evaluate actual contributions.

## MLflow (GP2 machine learning evidence)

The three classifier training runs are tracked with MLflow; the selected Linear SVM is deployed in the Node.js runtime. The [verified run IDs and metrics](ml/evidence/mlflow-runs.json) and [original MLflow snapshot](ml/evidence/mlflow-snapshot.zip) are included. To view them, install the training dependencies, run `python ml/restore_evidence.py`, and start the MLflow UI as described in [MLflow tracking and reproducibility instructions](ml/README.md#mlflow-tracking-and-submission-evidence). The normal website does not require Python or an MLflow server.

## Functional acceptance evidence

[Eight real-browser functional acceptance scenarios](docs/acceptance/README.md) passed with five independent synthetic account sessions. The evidence includes actual screenshots, measured automation durations and reproduction instructions. These are automated functional checks, not human usability study results.

## Documentation

- [Code guide: where to find the main features](docs/CODE-GUIDE.md).

- [Final GP2 report (PDF)](docs/GP-2026-032_Report.pdf) and [editable Word source](docs/GP-2026-032_Report.docx).
- [Final poster (print PDF)](docs/JUST_Smart_Support_Poster.pdf) and [poster image](docs/JUST_Smart_Support_Poster.png).
- [Submission and final Windows demonstration checklist](docs/SUBMISSION-CHECKLIST.md).

- [Student-origin dataset, frozen-model evaluation and mixed-data training experiment](docs/STUDENT-FIELD-EVALUATION.md) — 60 examples; the original frozen SVM achieved 48.33%. Refined hybrid routing scored 58/60 (96.67%) on those SAME inspected examples, not a new holdout; the remaining two go to manual review. The experimental mixed model was not promoted. [Hybrid results and tracked run](ml/evidence/student-field-hybrid-mlflow.json).
- [Newly authored bilingual frozen benchmark](docs/FRESH-CLASSIFIER-EVALUATION.md) — 66/80 categories correct (82.5%), versus 61/80 raw SVM. Conservative routing accepted 17/80; 6/8 separate routing probes passed. Not new actual-student data; limitations and MLflow evidence included.
- [Routing refinement and protected request checks](docs/ROUTING-REFINEMENT.md) — on the same inspected 80 prompts, 79/80 categories matched, 70 correct automatic routes, 10 review-required; separate final 16-prompt smoke test and policy probes. No independent real-student accuracy claim.
- [GP2 delivery and project management board](https://github.com/users/3latw/projects/1) (created 31 December 2026; milestones and remaining tasks).
- [Actual local Ollama verification results](docs/ollama-live-results.json) and [test scope and limitations](docs/VERIFICATION.md#actual-ollama-test-and-launcher-fix--31-december-2026).

- [GP2 implementation report and supervisor requirement mapping](docs/GP2-REPORT.md)
- [API contracts](docs/API.md), [generated route inventory](docs/API-inventory.md), and [Postman collection](docs/postman/JUST-Smart-Support.postman_collection.json) with [execution evidence](docs/postman/results.json).
- [Local concurrent-user benchmark](docs/load-results.json), reproduced using `node scripts/load-check.js` (no real accounts or live Ollama).
- [Database dictionary](docs/DATABASE.md) and [generated ER diagram](docs/ER.md)
- [Deployment and migration](docs/DEPLOYMENT.md)
- [Classifier comparison and full metrics](ml/artifacts/comparison.md)
- [Original baseline setup](docs/GP1-baseline-readme.md), retained for historical reference; GP2 instructions here take precedence.

## Development assistance

ChatGPT/Codex were used to assist with implementation, verification, documentation and language editing. The report explains the assistance and team responsibilities. Ollama is the separate local model used by the running application.

## Important limits

More independently collected student examples, supervisor agreement on research/operational policy and final official department names must come from the team. External email is not configured for the demo; the team confirms supervisor approval to retain in-app notifications instead (written confirmation was not provided). The initial audit did not have the GP1 report; the later final report reconciles the supplied GP1 requirements with the delivered system and implementation-aligned API and ER documentation.

Use a fresh private production database, approved university content and HTTPS before real deployment. The application makes no medical diagnosis or autonomous emergency decision. Protect student data and keep the training corpus separate from private ticket contents.

## Source

Based on [3latw/JUST-Smart-Support](https://github.com/3latw/JUST-Smart-Support), GP1 commit `e83ae9f85670a29582b5cd24b53cfcd9111b463c`. This independent variant is based on GP2 and belongs in `3latw/JUST-Smart-Support-3fast`. The original `JUST-Smart-Support-3` is retained separately.


### Additional student-origin feedback and faster support (build gp2-jwt-rest-9)

The team supplied another 50 de-identified student-origin Arabic examples, yielding **110 student-origin cases** across both batches plus 960 synthetic (1,070 collected). On batch B, the frozen hybrid scored 29/50 (58%); after inspecting those same cases, the refined service-intent layer matched 49/50 (98%) and correctly auto-routed 49/49 accepted cases, leaving one for review. This is a same-case regression, not independent accuracy. Rule priority agreement rose from 17/50 to 30/50. Detailed recognized service issues receive focused bilingual local guidance and rule priorities without running Ollama unnecessarily; other questions retain the local Ollama workflow. No model weights, Start-JUST.cmd or model download changed. 132 Node tests passed locally. See [batch B methodology, limitations and MLflow evidence](docs/STUDENT-FIELD-B-EVALUATION.md).


### Official-contact feature and updated GP2 evidence

Application revision [eb5372845753](https://github.com/3latw/JUST-Smart-Support-3fast/commit/eb53728457536ea2bfda401fc94daad7b4f24437) passed 138 Node.js tests and all five jobs in [GitHub Actions run 53020451578](https://github.com/3latw/JUST-Smart-Support-3fast/actions/runs/53020451578). The [official contact directory](docs/OFFICIAL-CONTACT-DIRECTORY.md) and recent-conversation lookups answer known public contact requests directly, without Ollama; uncertain queries are clarified rather than guessed. The final report, poster and submission checklist document this update. No classifier retraining or model download change is involved.

### Expanded official-site knowledge (1 January 2027)

The application adds 78 bilingual service and troubleshooting records from 25 public JUST references, 156 additional example questions (565 total), and direct verified retrieval before Ollama for confident matches. See [coverage, source notes and verification](docs/SITE-KNOWLEDGE-EXPANSION.md). Local `npm run check`: 143/143 passed. This is an incremental knowledge snapshot, not a live or complete website crawl or a retrained model. Existing `Start-JUST.cmd` and `qwen2.5:1.5b` remain unchanged.


Code revision [`eafd5b82aebf653fcf69ae006a32ff9dd6ec5d15`](https://github.com/3latw/JUST-Smart-Support-3fast/commit/eafd5b82aebf653fcf69ae006a32ff9dd6ec5d15) and [CI run 53052533633](https://github.com/3latw/JUST-Smart-Support-3fast/actions/runs/53052533633) (all five jobs passed). The updated [final report (PDF)](docs/GP-2026-032_Report.pdf), [editable Word source](docs/GP-2026-032_Report.docx) and [poster (PDF)](docs/JUST_Smart_Support_Poster.pdf) describe this expansion.

