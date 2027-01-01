# Graduation Project II — Implementation Report

## Project title

**Smart University Helpdesk System with Intelligent Ticket Management and Automated Student Support**

Independent student prototype for Jordan University of Science and Technology. This document describes the implemented GP2 code and its measured development experiments; it is not a claim of institutional adoption or a completed field study.

## Problem and contribution

The GP1 application handled accounts, tickets and messages. GP2 introduces a reproducible classical NLP experiment and operational automation: category suggestions, urgency rules, routing, similarity-based incident management, approved solution retrieval, persistent SLA processing and scoped service analytics. Human confirmation remains part of category correction, incident linking, FAQ approval and sensitive requests.

The code separates issue category from responsible department. This is necessary because a ticket can move between service teams without changing its original issue classification, and access must follow the currently assigned department. The application records who changed assignment/priority/status and why, preserving owner conversations and attachments when a ticket is reopened.

## Architecture

```mermaid
flowchart LR
    Student[Student Arabic / English UI] --> HTTP[Authenticated Node.js HTTP API]
    Staff[Department staff / General admin UI] --> HTTP
    HTTP --> Core[Ticket service and authorization]
    HTTP --> NLP[Portable TF-IDF classifier and urgency rules]
    HTTP --> Similarity[TF-IDF cosine: duplicates and FAQ]
    HTTP --> Corpus[Reviewed research contributions]
    Core --> DB[(SQLite / PostgreSQL)]
    Similarity --> DB
    Corpus --> DB
    Jobs[Periodic SLA and mail outbox task] --> DB
    Train[Offline grouped Python experiment] --> Artifact[Trained JSON weights]
    Artifact --> NLP
```

Runtime classification executes locally in Node.js with the same normalization and linear model parameters as the Python experiment. Optional Ollama/OpenAI conversation features from GP1 remain separate from the ticket classifier. The delivered application works without either service.

Source ownership:

| Component | Source |
|---|---|
| Authentication, static files, messages/download plumbing | `server/app.js`, `server/security.js` |
| Shared SQL adapters and transactional execution | `server/db.js` |
| Department/ticket workflows and event history | `server/ticket-service.js` |
| Incidents, recommendations, analytics, scheduler | `server/gp2.js` |
| Text features, model inference, priority and similarity | `server/intelligence.js` |
| Schema initialization/migration | `server/gp2-schema.js` |
| Reviewed non-identifying dataset collection | `server/dataset.js` |
| Bilingual UI and operational screens | `public/app.js`, `public/gp2-ui.js` |
| Dataset generation, experiments and figures | `ml/` |

## Dataset and experiment design

The committed development corpus contains 960 **synthetic** records: 120 per general category, 480 Arabic and 480 English. It is generated from 160 bilingual scenario groups, each with related wording variants. The eight categories are registration, academic, technical, financial, scheduling, student affairs, facilities/services and general inquiries. Every row contains description, category, priority, department and language, plus provenance, permission and group ID.

**Original model training corpus:** 960 synthetic examples. **Additional student-origin evaluation:** 60 de-identified Arabic examples, with source and permission confirmed by the team; individual consent records and respondent count were not independently verified. See [field evaluation](STUDENT-FIELD-EVALUATION.md). The app provides a voluntary student contribution form and an admin review/export process. Real contributions are not silently harvested from tickets and are not automatically published. A later field study must report actual respondent counts, permissions, annotation agreement and an independent student evaluation.

Preprocessing uses Unicode NFKC, Arabic diacritic and tatweel removal, Alef/Ya normalization, lowercase conversion and punctuation/whitespace normalization. Character 3–5 gram TF-IDF supports dialect spelling variation and both languages without depending on a particular Arabic tokenizer. Sublinear TF and L2 normalization are applied; vocabulary is limited to 12,000 features.

Each category's scenario groups are split with seed 42 into 60% train, 20% validation and 20% test: 576/192/192 records. All translations and variants of a group remain together. TF-IDF is fit on the training split only. Models are compared using validation Macro-F1; final test results do not select the winner. No retraining on test examples occurs after evaluation.

| Classifier | Validation accuracy | Validation Macro-F1 | Held-out accuracy | Held-out Macro-F1 |
|---|---:|---:|---:|---:|
| Multinomial Naive Bayes | 0.8385 | 0.8392 | 0.8802 | 0.8773 |
| Logistic Regression | 0.8802 | 0.8799 | 0.8906 | 0.8882 |
| Linear SVM | 0.9010 | 0.9011 | 0.8906 | 0.8883 |

Linear SVM is selected by validation Macro-F1. Full per-class precision, recall and F1, all confusion matrices, split metadata and the threshold-selection table are stored in [evaluation.json](../ml/artifacts/evaluation.json).

![Measured model comparison](../ml/artifacts/model-comparison.png)

![Held-out confusion matrices](../ml/artifacts/confusion-matrices.png)

The matrix shows meaningful errors rather than a fabricated perfect score. Technical examples have weaker recall and can overlap with other university service wording; real student data are needed to assess whether this persists. Repetitions within a synthetic scenario are not independent observations. Grouping reduces direct leakage but does not prove real-world generalization.

Confidence is a transformed top-two score margin, not a calibrated probability. A validation-selected threshold targets accepted-label accuracy while maximizing coverage. Low confidence or unknown vocabulary goes to human review. Student confirmation/correction is stored separately from the model suggestion. Sensitive routing rules take precedence over a conflicting student-selected public category.

## Operational behavior

Priority rules distinguish immediate examination/deadline problems, urgent work, normal support and routine inquiries using `critical/high/medium/low`. Staff can override a priority with a reason, producing an event and recalculated deadlines. Default SLA values are demonstration settings and can be configured by admins.

Routing uses category mappings to Admission/Registration, IT, Finance, Scheduling, Student Affairs, Facilities and General Review. Academic requests use the Academic department mapping; low-confidence classifications stay with General Review. No separate academic department selector or student deadline field is used. Reassignment changes permissions immediately; all APIs and downloads recheck the current assignment.

Duplicate candidates use character TF-IDF and cosine similarity (initial threshold 0.4). Only staff-visible non-protected tickets are compared. Staff create or extend a shared incident after reviewing candidates. Resolving an incident atomically closes its active members and notifies owners. Repeated resolution is safe; no student can see another student's request through similarity results.

FAQ recommendations compare the student's text with approved public questions (initial threshold 0.3), display source-backed answers and request resolved/unresolved feedback. A resolved outcome avoids a new ticket. An unresolved answer can be linked to the submitted ticket. Displaying an answer alone does not count as success. The demo includes eight bilingual starter answers checked against public IT/account and e-learning sources; production requires staff-approved content.

The scheduler scans stored timestamps at startup and every minute. It separately tracks first staff response and latest-cycle resolution. Durable unique job keys prevent repeated in-app reminders/escalations after restart. Escalation from every department targets administrators; staff access remains limited to their department. Students receive in-app notifications.

The dashboard filters by date, department, category, priority, status and query, and displays totals, distributions, overdue counts, satisfaction, incident-linked ticket counts, successful unique recommendation requests, weekly/monthly trends, frequent normalized titles and mean response/resolution minutes. Time means concern the latest service cycle; past cycles remain in event history. Recommendation-only resolutions are attributed to General Review and are not exposed to unrelated department staff.

## Supervisor requirement traceability

| Requirement | Implemented evidence | Remaining external dependency |
|---|---|---|
| Existing system improvements | Independent departments, scoped staff, reassignment, event history, attachments, notifications, reopening, bilingual UI and filters | Actual authorized university teams and operating policy |
| Dataset collection | 960 labeled synthetic examples, collection UI, consent/provenance columns, admin review/export | Voluntary real student contributions and supervisor-agreed protocol |
| Automatic classification | TF-IDF NB/LR/SVM experiment, real metrics and integrated selected model; 60-case field evaluation and mixed training | Additional independent student examples and improved classifier generalization |
| Priority detection | Four levels, urgency/deadline/exam rules, audited staff adjustment | Approved priority/SLA operating policy |
| Routing | Mapping rules, uncertainty review, automatic academic routing | Final department names and staffed ownership |
| Duplicate detection | TF-IDF/cosine, reviewable candidates, incidents and notifications | Validate thresholds on real examples |
| Solution recommendation | Approved FAQ database, pre-ticket suggestions, persisted outcome feedback | Continued official-source review and production FAQ approval |
| Escalation | Stored deadlines, startup/periodic scan, reminders, escalation, restart deduplication | Staffed supervisory response, real mail setup |
| Dashboard | Scoped charts, timing/satisfaction/overdue/duplicate/solution metrics and trends | Field data to interpret service performance |
| Report consistency | Source-generated dictionary, ER and route inventory with drift checks; explicit API contracts | Original GP1 report files to reconcile wording and figures |

## MLflow tracking (GP2 Report Section 4.4 / Appendix B)

MLflow 3.19.0 records each of the three classifier training runs, including TF-IDF and classifier parameters, dataset provenance, split sizes, metrics, full classification reports/confusion matrices and the fitted scikit-learn pipelines. All three restored models reproduced held-out predictions. The selected Linear SVM (validation Macro-F1 0.9011; held-out accuracy 0.8906 and Macro-F1 0.8883) is deployed as the exact portable model artifact logged in the selected run.

| Classifier | Actual baseline run ID | Role |
|---|---|---|
| Multinomial NB | `9ec9920ea3364862a806f8d40eff3b98` | Comparison |
| Logistic regression | `32ce0915a23341bdad1269bf48f157a0` | Comparison |
| Linear SVM | `6d44d801a21741009d4c60f4e2520599` | Selected deployed model |

The [run index](../ml/evidence/mlflow-runs.json), [complete archived tracking store](../ml/evidence/mlflow-snapshot.zip) and [restore/reproduction instructions](../ml/README.md#mlflow-tracking-and-submission-evidence) provide evidence. Results are from 960 synthetic examples only; they do not establish real student accuracy. MLflow runs offline during training; the deployed app uses the portable model and does not require a tracking service.

## Database and API alignment

Use [DATABASE.md](DATABASE.md), [ER.md](ER.md), [API.md](API.md) and [API-inventory.md](API-inventory.md) as the implementation-aligned references. They distinguish actual foreign keys from application-validated legacy fields. `npm run check` detects schema/inventory drift. The GP1 report, ER diagram and API document referred to by the supervisor were not supplied, so this report does not claim to have edited them.

## Verification and limitations

### Automated functional acceptance

A separate [functional acceptance execution](acceptance/README.md) tested the actual UI in Chromium on five independent synthetic account sessions. All eight scenarios passed, including the multi-student incident and shared reply flow. The linked report includes actual observations, screenshots and a machine-readable record. The scripted timings and sample service rating are not human usability/satisfaction measurements; live Ollama was not tested in this run.


### User Acceptance Testing (UAT): five real participants

The project team reported a small usability exercise with five real users of the application. Four participants provided answers to five questions about signing in, submitting a support request, the usefulness of the assistant, ease of use, and whether they experienced problems or slowdowns. The fifth participant provided a general comment and an overall rating only. Participants are identified by anonymous numbers.

| Participant | Easy sign-in | Submitted/followed support request | Useful assistant reply | Easy to use | Problems or slowdowns reported | Overall rating (out of 5) | General feedback |
|---|---|---|---|---|---|---:|---|
| P1 | Yes | Yes | Yes | Yes | No | 4 | — |
| P2 | Yes | Yes | Good | Yes | No | 3 | — |
| P3 | Yes | Yes | Yes | Yes | No | 4 | — |
| P4 | Yes | Yes | Good | Yes | No | 3 | — |
| P5 | Not provided | Not provided | Not provided | Not provided | Not provided | 4 | Good |

The mean overall rating was **3.6/5** (18 points out of a possible 25), based on all five participants. Three participants gave 4/5 and two gave 3/5. All four participants who answered the detailed questions reported easy sign-in, a successful support-request experience, ease of use and no problems or slowdowns. Two answered yes when asked about the usefulness of the assistant's reply, and two described it as good. P5's general positive comment cannot be attributed to any particular feature.

These results are preliminary, self-reported usability feedback relayed by the project team. Task completion times and direct observation records were not supplied. The small sample does not establish performance, classifier accuracy or usability for the wider university population. Further evaluation should ask what would improve the experience of participants who rated it 3/5 and measure response time on representative student devices. No new changes are claimed as a result of this feedback.

### Other verification and limitations

See [VERIFICATION.md](VERIFICATION.md) for executed tests, browser observations and unexecuted environment checks. Tests include migration, permissions after transfer, protected routing, ownership, rollback, model parity, shared incidents, SLA restart behavior and research data review. The software is a runnable GP2 prototype. Institutional deployment approval and further independent real data collection remain team responsibilities.

Public starter sources checked on 7 December 2026: [IT help](https://www.just.edu.jo/ar/Centers/cic/Pages/Help.aspx), [accounts and password services](https://www.just.edu.jo/ar/Centers/cic/Pages/category-services.aspx?CID=1), [official e-learning sign-in guide](https://elearn.just.edu.jo/help/elearning.pdf). Answers are summarized, retain source links and avoid hard-coded university dates or invented policy.

## Date-stamped final technical update — 30 December 2026

The final GP2 system restores the GP1 JWT sign-in mechanism with a fixed HS256 signature, issuer, audience, subject, expiry and revocation lookup. User and administrator login both receive the signed JWT in an HttpOnly SameSite cookie. Current roles and ownership come from the database. Existing scrypt password hashes and ticket records are retained. The project team reports supervisor approval of retaining scrypt and deferring native mobile development; written confirmation was not supplied.

The REST API checklist is now implemented: GET (retrieval), POST (creation), PUT (ticket status update), and DELETE (approved knowledge removal / FAQ retirement). The generated inventory contains 56 routes; legacy POST action endpoints are retained for compatibility. Newman 6.2.1 executed the submitted Postman collection: 16 requests, 29 assertions, all passed. Tests and reproducible commands are in [API documentation](API.md) and [verification record](VERIFICATION.md).

In a separate local load experiment, 1, 10, 25 and 50 concurrent synthetic authenticated users issued 1,440 HTTP requests with no failures. The 50-user profile completed 800 requests, with p95 latency 178.45 ms and measured throughput 515.18 requests/s. These measured results satisfy the stated local test criterion of p95 at most 2 seconds and zero errors, but latency increased with concurrency. Production scalability and Ollama inference speed are not established. See [load results](load-results.json).

The complete local Node.js suite subsequently passed all 108 tests, with no failures or skips. The Python/MLflow evidence and earlier browser acceptance results remain separate evidence; the final revision is revalidated in the repository CI. Human feedback and experiments remain reported separately without invented user observations.

## Additional evidence — 31 December 2026

[Actual student-origin field evaluation and mixed MLflow training](STUDENT-FIELD-EVALUATION.md): 60 new Arabic examples (team-reported source/permission), 960 synthetic original records, 1,020 combined experimental records. The frozen deployed SVM achieved 48.33% category accuracy (29/60). Mixed candidate selected SVM achieved 90.48% on the combined 189-record holdout, but just 40% (6/15) on its student-origin subset compared with 33.33% (5/15) for the original model on that same subset. The deployed artifact remains unchanged. No population-level accuracy is claimed.

[Actual Ollama verification and 108 automated tests](VERIFICATION.md#actual-ollama-test-and-launcher-fix--31-december-2026); [public project board](https://github.com/users/3latw/projects/1).

### Post-field refinement
The frozen SVM remains the same trained artifact. A bilingual, deterministic domain-signal layer now complements it for classification/routing, with ambiguous requests reviewed by staff. On the same inspected 60 student-origin examples, 58 categories matched (96.67%), 58 were routed correctly, and two were assigned to General Review. These are tuned regression results, not held-out field accuracy. The original 89.06% synthetic-holdout result and the earlier 48.33% frozen-SVM field measurement remain distinct. See [field evaluation](STUDENT-FIELD-EVALUATION.md) and [tracked hybrid regression](../ml/evidence/student-field-hybrid-mlflow.json).

The assistant uses a small checked bilingual C++ reference set and approved university account-recovery guidance for recognizable questions; other queries use the local Ollama model when available. The UI explicitly distinguishes local guides from generated replies. Model answers may be inaccurate, especially in Arabic; see [live quality evaluation](ASSISTANT-QUALITY.md). This is a student-support prototype, not proof of autonomous academic tutoring.

### Post-freeze bilingual evaluation
A new authored benchmark fixed reference labels before inference on 80 bilingual prompts (40 scenario groups) and compared the frozen raw SVM and hybrid classification. Results: 61/80 (76.25%) versus 66/80 (82.50%); hybrid macro F1 0.8229, Arabic 77.5% and English 87.5%. The hybrid correctly automatically routed 17/17 accepted cases but sent 63/80 to human review. Separate routing checks passed 6/8; an Arabic multi-issue case and an Arabic mental-health restricted-routing case failed. Neither the model nor its rules were tuned on these examples. This is a newly authored benchmark, not independently collected student data. See [fresh evaluation with MLflow evidence](FRESH-CLASSIFIER-EVALUATION.md). Further privacy-sensitive routing remediation and independently collected user testing remain necessary.

### Follow-up routing and protected requests
Build gp2-jwt-rest-8 expands bilingual routing cues, explicitly protects psychological-support requests, and surfaces multiple possible categories for student and staff review. Re-running the same inspected 80 examples after refinement gave 79/80 correct categories, 70 correct automatic routes, 10 manual reviews and 8/8 policy probes. These are tuned regression results. A separate 32-prompt initial candidate benchmark yielded 28/32 and exposed a further multi-issue gap; a subsequent follow-up regression passed all ten policy cases. A final small frozen 16-prompt authored benchmark yielded 16/16 categories, 12/16 automatic routes and 6/6 policy checks. All new examples are fictional, not a real student field study; 129 automated tests passed, including protected staff access. See [full results, limitations and MLflow runs](ROUTING-REFINEMENT.md).


## Final submission documents — 31 December 2026

The team confirms the frontend/backend allocation described in the [final GP2 report](GP-2026-032_Report.pdf) and approved scope changes (responsive web instead of native mobile, scrypt with restored JWT, and in-app notifications). No dated individual work logs or signed supervisor minutes were supplied. The report links to actual browser screenshots in [acceptance evidence](acceptance/README.md) rather than embedding screenshots, in accordance with the university report template. [Final poster](JUST_Smart_Support_Poster.pdf) and [submission checklist](SUBMISSION-CHECKLIST.md) use the same verified results. The final Windows laptop demo and final video remain team tasks.


## Final student-origin evaluation update — 31 December 2026

The second batch adds 50 anonymized student-origin Arabic examples (110 in both batches; 1,070 collected with 960 synthetic). The initial frozen hybrid achieved 29/50 (58%), with 15/18 correct automatic routes and 32 reviews. A subsequently refined bilingual service-intent and guidance layer, using inspected complaints, matched 49/50 (98%) on the same batch; 49/49 accepted routes were correct and one required review. Rule priority agreement increased from 17/50 to 30/50. This is regression evidence, not generalization. The original model weights are unchanged. On the refined 12-case live replay, every response was an explicit local service guide, and 8/12 priorities agreed; an open-ended programming probe still reached real local AI. 132 Node tests passed locally. [Detailed methodology, limitations, and MLflow runs](STUDENT-FIELD-B-EVALUATION.md).


## Official university contact lookup and conversation context — 31 December 2026

The assistant now resolves public professional contacts from a reviewed, source-linked local snapshot of 112 distinct staff identities across six IT departments (one partial staff list), seven leadership roles and 12 office or professional contacts. Known contact queries return directly without waiting for Ollama. Recent conversation context resolves follow-ups such as “his email” to the referenced person or department; ambiguous or missing identities lead to clarification or an official source rather than fabricated information. The UI distinguishes official-directory answers from local generation. Open questions can still use Ollama. This is a dated and partial snapshot, not a live university-wide roster; changes in staff appointments require re-verification.

The application revision [eb53728457536ea2bfda401fc94daad7b4f24437](https://github.com/3latw/JUST-Smart-Support-3fast/commit/eb53728457536ea2bfda401fc94daad7b4f24437) passed 138 Node.js tests, including six new contact regression tests; [GitHub Actions run 53020451578](https://github.com/3latw/JUST-Smart-Support-3fast/actions/runs/53020451578) passed all five jobs (SQLite, PostgreSQL, Docker, machine-learning and Postman). Contact checks exercise Arabic/English lookup, short follow-ups, unavailable or ambiguous identities, fabricated-contact rejection and authenticated HTTP responses without a model call. These are deterministic regression checks, not a new live Ollama benchmark or new classifier training. See [official directory and source notes](OFFICIAL-CONTACT-DIRECTORY.md). The updated 42-page report and poster preserve the earlier ML evaluation results and their limitations.

## Incremental official site knowledge — 1 January 2027

The latest code extends the local source-backed knowledge system with 78 bilingual service records, 25 public JUST references and 156 additional expected questions (565 total). Reviewed answers include official URLs; confident matches bypass the language model, while approved administrator documents retain priority. All 143 local Node.js tests passed, including five new integration/regression tests. The classifier, training dataset and Ollama model were not changed. For the new implementation and limits see [the supplemental evidence](SITE-KNOWLEDGE-EXPANSION.md). Code revision [`eafd5b82aebf653fcf69ae006a32ff9dd6ec5d15`](https://github.com/3latw/JUST-Smart-Support-3fast/commit/eafd5b82aebf653fcf69ae006a32ff9dd6ec5d15) and [CI run 53052533633](https://github.com/3latw/JUST-Smart-Support-3fast/actions/runs/53052533633) (all five jobs passed). The final PDF/Word and poster now document the expanded application; previous evaluation figures remain qualified and unchanged.

