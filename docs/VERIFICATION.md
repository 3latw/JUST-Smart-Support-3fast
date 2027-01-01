# Verification record

Date: 7 December 2026. Runtime: Windows, Node.js `v24.14.1`, Python 3.12. Results below distinguish executed checks from configured CI checks.

## Automated application checks

`npm run check` passed with 41 tests reported: **40 passed, 0 failed, 1 skipped**. The skipped inherited PDF extraction test reports `Poppler not installed`. JavaScript syntax checks and generated database/ER/API drift checks also passed: 22 table definitions, 51 registered API routes.

Coverage includes existing account verification/login/reset, ownership and department boundaries, attachments/downloads, conversations/status/ratings, knowledge, appointments, SSE and assistant fallbacks, plus:

- GP1 category/priority/staff migration, preserved records and idempotent startup.
- Portable Node classifier prediction and score-margin parity with held-out scikit-learn fixtures.
- Immediate exam priority, routine inquiry priority and protected human referral rules.
- Independent assignment, transfer reasons, loss of previous-department access and attachment denial after transfer.
- Staff priority changes; owner reopening with history and a fresh response cycle.
- Protected text remaining private even with a conflicting student-selected general category.
- Cosine candidates restricted to authorized staff; atomic incident linking/resolution.
- FAQ ownership and idempotent feedback; invalid recommendation reference rolling back ticket creation.
- Deadline reminders, escalation deduplication across actual app restart, student replies not stopping response SLA, and protected escalation not notifying general admins.
- Academic department configuration/routing and department-scoped appointment decisions.
- Research contribution validation, lack of user link, admin review and approved CSV export.
- JSON null bodies producing 400 instead of a TypeError.

A targeted security mutation removed the protected-category precedence rule. The workflow test failed on the expected `mental_health` vs `it` mismatch. The source was restored immediately. This verifies that the privacy regression test detects the omitted guard rather than merely executing it.

## ML experiment and data checks

Three Python pipeline tests passed: disjoint scenario groups across splits with all categories represented; refusal of student data lacking permission or containing identifiers; refusal of duplicates assigned to different groups.

The actual experiment trained Multinomial NB, Logistic Regression and linear SVM on 960 synthetic bilingual records. Validation Macro-F1 selected SVM. Held-out accuracy: 0.8906; Macro-F1: 0.8883. Full precision/recall/F1 and confusion matrices are committed in `ml/artifacts/evaluation.json`. Figures were generated from those measured values and visually inspected. **No real student benchmark has been run.**

The final training command was rerun after normalizing input hashes for cross-platform line endings; it reproduced the selected model and recorded scores. Dataset partitions have 576/192/192 records and disjoint scenario groups.

## Browser observations

Executed in a real local browser against http://127.0.0.1:3000:

- Student login; Arabic description triggered category/priority suggestion.
- Approved official-source FAQ appeared before ticket creation; choosing unresolved retained the description and allowed submission after confirmation.
- Student ticket appeared with assigned department and status.
- Admin login; dashboard displayed distributions, trends, counts and measured first-response time.
- English language switch; admin ticket details, reply submission and recorded reply.
- Staff status closure, student-visible closed state, owner reopen, and the resulting open state.
- Deadline settings, incident screen navigation, research review screen and voluntary contribution form rendered.
- A phone-sized viewport was visually inspected; document scroll width equaled its client width, with no horizontal overflow on the observed dashboard. Temporary viewport override was reset.
- Captured browser error/warning logs were empty for these flows.

These observations are a focused smoke check, not a full screen-reader/contrast/performance certification or exhaustive browser compatibility matrix.

## Packaging and external checks

- `node server/start-local.js --no-browser` recognized the running GP2 application and completed without contacting Ollama.
- `npm audit --omit=dev --audit-level=high`: **0 vulnerabilities** reported against the generated lockfile.
- API inventory and ER/database dictionary are generated from source; `--check` detects mismatches.
- Docker image configuration now copies the trained model; the local Docker daemon was unavailable, so no local Docker build/start was completed.
- PostgreSQL/Poppler/Docker CI jobs and an ML retraining/parity job are configured. This record does **not** claim those remote jobs ran.
- Live email delivery and live optional Ollama/OpenAI calls were not exercised with real credentials. In-app notification behavior was tested.
- The original GP1 report, ER and API document were not provided. Implementation-aligned replacement documentation is included; unseen originals were not edited.

Before institutional deployment, collect/review actual student examples, confirm authorized departments and operating policy, configure real email delivery, and run the deployment environment's checks. These are explicit external dependencies rather than fabricated completion evidence.

## User-requested update — 8 December 2026

The user explicitly changed the access policy: administrators now access all departments, including medical/counseling tickets, attachments, history, appointments and statistics. The earlier 7 December statement about excluding general admins is historical and superseded. Staff are still restricted to their assigned department; student ownership remains enforced.

The academic department selector and student-provided deadline were removed from both the form and ticket/classification logic. Academic requests use the category mapping; urgency comes from the description. Existing administrative SLA processing is retained.

Latest local check: 43 tests reported, 42 passed, none failed, one inherited PDF test skipped for missing Poppler. Three ML pipeline tests passed. New integration tests log in all ten independent department demo employee accounts, validate each role/department, verify admin access to medical attachments/history/appointments/statistics, verify staff isolation, and confirm production neither creates nor exposes demo accounts.

A real browser check confirmed the request form contains only title, description, category, confirmation and files. All twelve demo shortcuts appeared, and the Finance staff shortcut successfully signed into its own department dashboard. Browser error/warning logs were empty. No real student or staff credentials are included in the demo list.

## University knowledge update — 8 December 2026

`npm run check` passed with 46 tests reported: 45 passed, none failed and one existing PDF extraction test skipped locally because Poppler is absent. New checks cover 21 different Arabic/English source-backed questions, spelling variants, a short link follow-up, an approved policy update taking precedence and unrelated questions not selecting a university topic.

The main university homepage, official complaints portal, Course Schedule filters and result columns, IT Help/Services and library FAQ were inspected in a normal browser. E-learning, its current platform and the support guide were also read. The generated [source inventory](UNIVERSITY-SOURCES.md) documents the 23 reviewed topics. This is a bounded knowledge expansion, not an exhaustive crawl, live schedule connection or university-wide measured answer accuracy.

After restarting the local server, a browser smoke check verified a student asking for the Moodle app address, submitting a suggestion, and current seats. Responses displayed the corresponding official links and source controls. The seat question explicitly stated that live counts could not be confirmed.

## Conversation and campus expansion — 8 December 2026

`npm run check` passed with 82 tests reported: 81 passed, none failed, one inherited Poppler-dependent PDF extraction test skipped locally. This includes a coverage check exercising all 313 generated question-bank examples through the actual answer pipeline; it is not an independent accuracy benchmark. Separate tests cover 28 additional campus questions, natural greetings, mixed greeting/questions, preservation of case-sensitive code, unknown/private staff details, sensitive history and medical/complaint routing boundaries.

The public Academics directory, the expanded Engineering and Computer/IT department menus, Computer Science Academic Staff, the Arabic Students services page and the regulations index were inspected. The grading-system page exposed an embedded document that was not read; explanations therefore use general weighted-average principles and link to official rules without asserting university-specific scales or thresholds. Thirty student-life explanations and routes were added, alongside 13 academic destinations, 14 department links and 33 public Computer Science professional identities. Staff records do not include private numbers, offices, office hours or live assignments.

A final real-browser check confirmed the greeting reply has no suggested-department or ticket controls, a greeting followed by a project-supervisor question answers both parts, the IT department list links to six departments, and a named Computer Science instructor returns the published professional email and official portfolio. Browser warning/error logs for the final observed flow were empty.

## Ollama response performance update — 28 December 2026

The default model remains qwen2.5-coder:3b; the SVM classifier and priority fallback remain intact. Local chat uses at most one Ollama generation attempt per question, a shorter prompt and a 384-token generation budget. Model warm-up runs in the background at startup; requests retain the model for 15 minutes of inactivity. The browser displays incremental draft text from the authenticated NDJSON response and replaces it with the final answer and routing. The original JSON endpoint still works.

Local verification: `npm run check` passed all 100 tests (0 failures, 0 skips), including the new mocked Ollama tests for single-attempt fallback, progressive stream decoding and authenticated HTTP transport. A separate mocked startup check delayed the tags response by 2.2 seconds and verified successful startup, the 15-minute warm-up request and enabled configuration. These are simulated model-service checks; actual Ollama token speed, CPU/GPU utilization and browser rendering on the user's Windows laptop have not been benchmarked.

## CPU-friendly defaults — 28 December 2026

For the reported four-core i7-8650U, the default inference setting is two threads, one-minute idle retention and no background warm-up. The same model, streaming and classification workflow are preserved. The settings are configurable in .env. This is a responsiveness trade-off; generation can be slower, especially on the first request after an idle unload, and it is not a hard CPU utilization cap.

`npm run check` passed all 101 tests (0 failures, 0 skips). A mocked launcher and HTTP check confirmed startup only checked model availability, loaded no model proactively, and submitted the first chat request with two threads and one-minute retention. Real performance on the Windows laptop has not been measured.

## Separate fast-model variant — 28 December 2026

The default local model is now qwen2.5:1.5b with three inference threads, two-minute idle retention, no automatic warm-up and a 320-token assistant budget. The previous 3B model remains an optional explicit configuration. The original GitHub repository remains unchanged; this variant is published separately.

All 101 automated tests passed. A mocked launcher/HTTP test with both model names installed verified that the launcher selected qwen2.5:1.5b, did not load a model proactively, and sent the first request with the configured defaults. Actual latency, Arabic answer quality and model behavior on the user's Windows machine remain unmeasured.

## Automatic incident suggestions and shared replies — 28 December 2026

The incident page now offers disjoint groups of recent active, unlinked non-protected tickets in the same category and department, using description-only TF-IDF/cosine and a small set of equivalent support phrases. Every pair in a group must meet the 0.4 score threshold. Groups are suggestions for staff review, not confirmed duplicate diagnoses; scan is limited to the most recent 200 eligible tickets and 30 groups. Staff can select tickets, create an incident, and explicitly send one shared reply to all active linked tickets; optional resolution closes and notifies them in one transaction.

All 103 tests passed including the new similarity and authenticated HTTP integration tests for different students, authorization, closed/linked/protected exclusions, shared reply history, notifications and atomic closure. The local browser executable was unavailable, so interactive rendering in a real browser has not been verified.

## Expanded incident review — 28 December 2026

Incident suggestions now compare normalized descriptions in the same department across categories using character similarity, support concepts and specific service/symptom signals. The suggested-group threshold is 0.25 (heuristic, not probability); weaker groups require manual selection. The incident page also always shows full descriptions for all scanned eligible tickets, including unmatched requests, with nearest-match references, and exposes linked descriptions in recorded incidents. No automatic linking or additional Ollama calls are introduced.

All 104 automated tests passed, including three differently phrased section-capacity requests across categories, unrelated payment requests, full-description visibility, access boundaries and shared replies. The user's actual three descriptions and live Windows browser rendering have not been verified.

## MLflow experiment tracking — 29 December 2026

Executed Python 3.12 with the pinned MLflow 3.19.0 and scikit-learn 1.9.1 dependencies. Three actual training runs finished, their fitted pipelines were saved and reloaded, and test predictions matched after reload. Verified the recorded metrics, parameters, actual model artifacts and selected portable model hash. Restored the entire SQLite/model snapshot into a different directory and independently verified all three original run IDs and loadable models again. The new selected SVM artifact and its parity fixtures are committed; the SHA-256 of the shipped JSON exactly matches the selected MLflow run's deployment artifact (d09cc9867112b64b6f442a057a8e46c8498885b7e5aa413e3a425f0aa2611543). The previous artifact differs at the byte/feature level, but split, class predictions on parity fixtures, evaluation metrics and confidence threshold were unchanged.

Local node checks: 104 passed, zero failed/skipped. Python pipeline tests: 3 passed. The published baseline contains only synthetic development evidence (960 records, no real student data). MLflow is not part of the web runtime and Ollama is unchanged. The updated CI workflow checks baseline evidence, retrains and uploads the new run artifacts. See [run IDs](../ml/evidence/mlflow-runs.json) and [restore/reproduction instructions](../ml/README.md#mlflow-tracking-and-submission-evidence).

## Browser functional acceptance — 29 December 2026

Tested the published application commit `5dc68763b652d35e25cbf262d9ec0798c4b3a331` with actual headless Chromium and isolated synthetic data. All eight functional scenarios passed on five independent scripted account sessions (three students, one registration employee, one administrator); no uncaught browser page errors. Tests include student registration/sign-in, source-linked assistant fallback, ticket creation/routing, role isolation, complete three-request group review, shared reply and closure, notifications, owner rating/reopening, dashboard totals, mobile-width web layout, appointment approval and synthetic research example review/export. [Full results, screenshots and reproduction instructions](acceptance/README.md). These are not real participant usability results. Ollama live inference and real email delivery were not exercised.

## Final JWT authentication, REST methods and API/load verification — 30 December 2026

The final GP2 revision restores the original requirement for a signed, expiring JWT. Password hashing remains salted scrypt; the project team reported supervisor approval of that change. A JWT is issued on login in an HttpOnly SameSite=Strict cookie, contains a fixed issuer/audience and subject, and expires after seven days. HS256 signature, claims, current role and server-side stored SHA-256 token digest are verified. Logout and password reset revoke tokens, including matching open notification streams. Demo mode uses an ephemeral signing key unless configured; production requires a private random 64-character hexadecimal JWT_SECRET and HTTPS. The prior opaque cookie expires on upgrade; existing student accounts and ticket records are unchanged.

The API adds PUT /api/ticket?id=… for authorized ticket status replacement, DELETE /api/documents?id=… for an administrator's public knowledge deletion, and DELETE /api/faqs?id=… for administrator FAQ retirement. The browser now uses these methods. The old POST routes still work for compatibility. The generated inventory contains 56 routes spanning GET, POST, PUT and DELETE.

**Local automated application checks: 107 passed, 0 failed, 0 skipped.** Added independent tests for expiry, signature and claim tampering, wrong key, replay after logout or password reset, revoked/absent token, per-resource authorization, malicious origin, invalid payload, idempotent status updates/deletions and preserved FAQ history. Tests use isolated synthetic databases. Existing application tests continue to pass.

**Actual Postman collection execution:** Newman 6.2.1 executed 16 HTTP requests and 29 assertions; zero failures. The [collection](postman/JUST-Smart-Support.postman_collection.json) and [sanitized results](postman/results.json) are included. Reproduce using `node scripts/postman-check.js`. The runner provisions and removes its own demo SQLite database, omits raw cookie/token/body data from its published summary, and is also configured in CI.

**Local concurrent-user load check:** 1,440 authenticated HTTP requests across 1, 10, 25 and 50 concurrent synthetic users, with zero failures. At 50 users (800 requests), measured p95 latency was 178.45 ms and throughput 515.18 requests/second. All profiles met the proposed local criterion of zero errors and p95 under 2,000 ms. Latency increased as concurrency rose; therefore the result does not claim absence of degradation. The measured environment was Linux x64, Node 24.24.0, AMD EPYC 7763, 9 available parallel workers, local disk SQLite and loopback HTTP. Login/registration setup, live Ollama, email and external network latency were excluded. Reproduce using `node scripts/load-check.js`; [raw measurements](load-results.json) contain no private data. Higher concurrency and sustained production capacity remain unverified.


## Actual Ollama test and launcher fix — 31 December 2026

Executed using the actual official Ollama **0.40.26**, not a mock or a cloud LLM, with the installed **qwen2.5:1.5b** model (Q4_K_M; digest `65ec06548149b04c096a120e4a6da9d4017ea809c91734ea5631e89f96ddc57b`). Test used an isolated demo database and local JWT-authenticated HTTP requests; the actual student assistant API returned `mode: local-ai` for all three questions. The Ollama process reported the model loaded on CPU (0 bytes of GPU VRAM), context 4096; Linux x64 AMD EPYC 7763, 9 logical CPUs, 9.73 GiB RAM, three inference threads, two-minute retention. No actual student data or external email was used.

**Before fix:** the real service and model were detected but the Windows launcher's Node.js entry point exited with code 1 and “JUST Smart Support did not respond on port 3097.” The cause was a stale expected build identifier after JWT changes. **After fix:** both `/api/config` and `start-local.js` read one shared build constant. Fresh startup and repeat launch with the same running server passed; a new automated regression test covers the launcher without needing Ollama. The Windows CMD wrapper itself was not executed on Linux. After the fix, the full local `npm run check` passed: **108 automated tests, zero failures or skips**, and the documentation inventory check passed (22 tables and 56 routes).

| Live test | Observed result | Total time | First preview |
|---|---|---:|---:|
| Start with installed Ollama model | Model detected, application ready | — | — |
| Start again against same server | Recognized running server; exit 0 | — | — |
| Unauthenticated assistant call | HTTP 401 | — | — |
| English C++ pointer question (JSON) | HTTP 200, local-ai | 15.129 s | not streamed |
| Arabic C++ pointer question (NDJSON) | HTTP 200, local-ai, 57 preview events | 10.608 s | 7.316 s |
| Arabic e-learning password question (NDJSON) | HTTP 200, local-ai, 39 preview events | 3.231 s | 0.639 s |

**Transport/integration smoke test: 6/6 passed**; the pass condition checks application readiness, access control, non-empty real model answers, and streaming where required. It does not measure answer accuracy. Manual inspection: the English pointer definition is broadly correct but lacks a requested code example and shows unrelated e-learning links; the Arabic pointer explanation is inaccurate and omits an example; the password response refers to support rather than providing useful recovery steps. This is a small-model quality limitation; the model is not a reliable substitute for approved university guidance. These timings are from this Linux environment, not the team's Windows laptop, and should not be generalized.

Reproduce with the actual local service and the model installed:
```sh
ollama pull qwen2.5:1.5b
node scripts/ollama-live-check.js work/ollama-live-results.json
```

Ensure Ollama is already running before executing the script. It creates its own isolated temporary demo in memory, authenticates via a demo account, checks the HTTP API, and stops that application process at the end. [Raw measured results](ollama-live-results.json) contain only synthetic example questions, answers and timing metadata; no JWTs, passwords, or actual ticket records. On the user's Windows computer use Start-JUST.cmd for the normal demo.

[GP2 delivery board](https://github.com/users/3latw/projects/1) created and linked to the repository on 31 December 2026. It records retrospective completed milestones and outstanding tasks, not invented dated sprint histories. The team opted not to configure external email for the demo; in-system notifications remain. External email was originally requested by the supervisor; approval of its omission was not confirmed at the time of this initial entry. The team subsequently confirmed supervisor approval to use in-app notifications instead (no written confirmation supplied). See the following dated section for the subsequent student-origin evaluation.

## Student-origin evaluation and experimental retraining — 31 December 2026

The team supplied and authorized de-identified use of 60 Arabic student-origin descriptions. Tested the unchanged deployed model: 29/60 categories correct (48.33%), rule-based priority agreement 23/60 (38.33%), and 27/50 accepted routes correct (54%). Trained three mixed-data candidates on a grouped 1,020-record corpus using MLflow. The validation-selected SVM achieved 90.48% on its predominantly synthetic mixed holdout; on the same 15 student-origin holdout records it classified 6 correctly versus 5 for the original model. The candidate was not deployed. [Full evidence, de-identified data, results, actual run IDs and limitations](STUDENT-FIELD-EVALUATION.md). The original synthetic training and deployment evidence remains unchanged.

## Hybrid classification and local assistant refinement

Build `gp2-jwt-rest-7`: the frozen SVM artifact is unchanged; the runtime combines it with bilingual domain rules. Same-case tuned regression matched 58/60 categories (96.67%), routed 58 correctly, and directed two uncertain cases to General Review. Do not cite this as independent accuracy; see [field evaluation](STUDENT-FIELD-EVALUATION.md) and [MLflow run](../ml/evidence/student-field-hybrid-mlflow.json). `npm run check` passed 126 tests. Six curated examples compiled and executed; see [assistant quality and actual live Ollama evidence](ASSISTANT-QUALITY.md). The underlying local model still has limitations on unrecognized Arabic questions.

## Newly authored frozen evaluation
[Fresh bilingual benchmark](FRESH-CLASSIFIER-EVALUATION.md): 80 new assistant-authored prompts, balanced across Arabic/English and eight categories, 66 correct (82.50%) hybrid versus 61 (76.25%) raw SVM on the same frozen implementation. Automatic review coverage is conservative: 17/80 routed correctly, 63/80 manual. The eight separate policy probes passed six; Arabic mixed requests and restricted mental-health routing need follow-up. Results are logged in MLflow with model, code and dataset hashes, and are not a new actual-student field study.

## Routing refinement (build gp2-jwt-rest-8)
129 automated tests passed. Tested new Arabic counseling requests, protected explicit selection and mixed request handling through real HTTP routes; ordinary General Review staff could not access the protected ticket. Same inspected 80-case regression: 79/80 categories, 70 correct routes, 10 manual; 8/8 previous policy checks. Additional authored benchmark evidence and original failure are retained. [Protocol, results, MLflow IDs and browser limitation](ROUTING-REFINEMENT.md).


## Final submission documentation check — 31 December 2026

The 42-page report has 29 numbered main-chapter pages, with interface screenshots preserved in the [actual browser acceptance evidence](acceptance/README.md) and linked in Section 4.2. The updated poster identifies 129 passing Node.js tests, 960 synthetic plus 60 student-origin examples, 89.06% original synthetic-holdout accuracy, and the distinct 29/60 initial versus 58/60 same-case tuned result. The final poster PNG was independently QR-decoded to `https://github.com/3latw/JUST-Smart-Support-3fast`; the PDF link has the same destination. The fixed application revision's CI run #15 and documentation-only run #18 each completed all five jobs successfully. Earlier visual acceptance and live CPU-only Ollama checks remain qualified as such, not evidence of a new Windows-laptop test. Signatures and the demonstration video remain the team's responsibility.


## Additional batch B verification — 31 December 2026

Frozen evaluation: raw 27/50, hybrid 29/50. Actual 12-case local Ollama baseline: 12 nonempty responses, 11 local AI, 2 judged adequate by one AI-assisted review. After inspecting errors, 49/50 category matches on the same 50, 49 correct accepted routes and one manual review; rule priority agreement 30/50. Refined live replay: 12/12 local guides, 8/12 priority agreement; no generated responses for those recognized cases. Distinct open-ended query returned real local AI. Local npm check: 132 pass, 0 fail. New scores are development regression, not independent accuracy. [Evidence and MLflow](STUDENT-FIELD-B-EVALUATION.md).

The previous batch B documentation was pinned to application commit `db3b1434725c012c79881f78dce285ff9a315bd8`. Code CI [run 53013246574](https://github.com/3latw/JUST-Smart-Support-3fast/actions/runs/53013246574) completed successfully: SQLite, PostgreSQL, Docker, machine-learning and Postman (5/5). The report and poster distinguish frozen results from the same-case refinement.


## Official university contact lookup and conversation context — 31 December 2026

The assistant now resolves public professional contacts from a reviewed, source-linked local snapshot of 112 distinct staff identities across six IT departments (one partial staff list), seven leadership roles and 12 office or professional contacts. Known contact queries return directly without waiting for Ollama. Recent conversation context resolves follow-ups such as “his email” to the referenced person or department; ambiguous or missing identities lead to clarification or an official source rather than fabricated information. The UI distinguishes official-directory answers from local generation. Open questions can still use Ollama. This is a dated and partial snapshot, not a live university-wide roster; changes in staff appointments require re-verification.

The application revision [eb53728457536ea2bfda401fc94daad7b4f24437](https://github.com/3latw/JUST-Smart-Support-3fast/commit/eb53728457536ea2bfda401fc94daad7b4f24437) passed 138 Node.js tests, including six new contact regression tests; [GitHub Actions run 53020451578](https://github.com/3latw/JUST-Smart-Support-3fast/actions/runs/53020451578) passed all five jobs (SQLite, PostgreSQL, Docker, machine-learning and Postman). Contact checks exercise Arabic/English lookup, short follow-ups, unavailable or ambiguous identities, fabricated-contact rejection and authenticated HTTP responses without a model call. These are deterministic regression checks, not a new live Ollama benchmark or new classifier training. See [official directory and source notes](OFFICIAL-CONTACT-DIRECTORY.md). The updated 42-page report and poster preserve the earlier ML evaluation results and their limitations.

## Expanded source-backed university knowledge (1 January 2027)

`npm run check`: **143 passed, 0 failed, 0 skipped**, including 138 existing tests and five new top-level tests for expanded source-backed knowledge. The five tests cover the 156 added constructed question examples, 16 alternative regression phrasings, eight negative controls, source follow-ups and approved-document precedence, and authenticated HTTP integration. The original 409 example bank entries are preserved (565 overall). These are authored coverage and regression tests, not independent user accuracy or a measured live Ollama benchmark. See [coverage and limits](SITE-KNOWLEDGE-EXPANSION.md).


Code revision [`eafd5b82aebf653fcf69ae006a32ff9dd6ec5d15`](https://github.com/3latw/JUST-Smart-Support-3fast/commit/eafd5b82aebf653fcf69ae006a32ff9dd6ec5d15) and [CI run 53052533633](https://github.com/3latw/JUST-Smart-Support-3fast/actions/runs/53052533633) (all five jobs passed). The updated report and poster describe this exact code revision and keep earlier experimental evaluations separate.
