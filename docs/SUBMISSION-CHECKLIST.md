# GP2 final submission checklist — JUST Smart Support

Project **GP-2026-032**, Application Track, Computer Science, 2026/2027.

## Verified deliverables and evidence

| Item | Evidence |
| --- | --- |
| Public repository | [JUST-Smart-Support-3fast](https://github.com/3latw/JUST-Smart-Support-3fast) |
| Fixed application revision evaluated in the report | [eafd5b82aebf653fcf69ae006a32ff9dd6ec5d15](https://github.com/3latw/JUST-Smart-Support-3fast/commit/eafd5b82aebf653fcf69ae006a32ff9dd6ec5d15) (later documentation-only commits do not change the code) |
| GP2 report | [PDF](GP-2026-032_Report.pdf), [editable DOCX](GP-2026-032_Report.docx); 29 main-chapter pages, 42 total |
| Poster | [Print PDF](JUST_Smart_Support_Poster.pdf), [PNG](JUST_Smart_Support_Poster.png); QR verified to the public repo |
| Setup and API | [README](../README.md), [API](API.md), [Postman collection](postman/JUST-Smart-Support.postman_collection.json) |
| CI and Docker | [Application CI run 53052533633](https://github.com/3latw/JUST-Smart-Support-3fast/actions/runs/53052533633) (5/5 succeeded), [Dockerfile](../Dockerfile) |
| Application testing | [Verification record](VERIFICATION.md): 143 local Node.js tests, 29 earlier Postman assertions, eight earlier browser scenarios, human feedback (five users) |
| Browser screenshots | [Acceptance record and original images](acceptance/README.md), earlier revision, real browser with synthetic accounts |
| MLflow | [Reproduce and restore evidence](../ml/README.md), [training run IDs](../ml/evidence/mlflow-runs.json), [student-origin evaluation](STUDENT-FIELD-EVALUATION.md), [frozen evaluations and routing refinement](ROUTING-REFINEMENT.md) |
| Local AI | [Actual Ollama quality evidence](ASSISTANT-QUALITY.md); 10 targeted checks passed, including two generated answers |
| Official directory and knowledge | [Public contact notes](OFFICIAL-CONTACT-DIRECTORY.md), [expanded service records](SITE-KNOWLEDGE-EXPANSION.md); direct answers without Ollama for verified matches; 156 new constructed aliases checked |
| Project management | [Public Projects board](https://github.com/users/3latw/projects/1); retrospective milestones and outstanding work |

The team confirms supervisor approval for deferring native mobile development, retaining scrypt instead of bcrypt with restored JWT, and using in-system notifications. Written confirmation was not provided. The team's actual allocation is frontend (Ala'aldin) and backend (Abdallah), not independently verified individual commit attribution. Do not fabricate dated records.

## Remaining team actions (not claimed complete)

- [ ] Review the report, print/fill the intellectual-property form and obtain genuine student and supervisor signatures and signing date. Sign the declaration as applicable. Upload only the signed copy privately through the university form; keep the public repository's copy unsigned.
- [ ] Run the final Windows demo on the laptop: install Node.js 24 LTS and Ollama, install the model once using `ollama pull qwen2.5:1.5b`, then double-click `Start-JUST.cmd` and open `http://127.0.0.1:3000/`. Use only the [demo accounts](DEMO-ACCOUNTS.md) for demonstrations.
- [ ] Check the terminal reports the selected model as ready; ask an unfamiliar programming question and verify genuine local generation, not only a saved guide or fallback. While receiving a response, run `ollama ps` in another CMD window. Record observed latency; use a non-sensitive demo question. Confirm student sign-in/ticket submission, department routing, similar-incident linking, shared reply, student notification and admin dashboard.
- [ ] Stop the application with Ctrl+C in its terminal; close the browser tab. If desired, unload the model using `ollama stop qwen2.5:1.5b`.
- [ ] Record the required 5–10 minute MP4 showing the actual application and evidence. Each member should explain their own role, the test qualifications and why the project uses a local model and hybrid classification.
- [ ] Submit the signed PDF (as required), fixed repository revision/link, poster PDF or image and MP4 through the university GP Project Submission form before 10 January 2027, 11:59 PM (Amman). Confirm the form's required fields and receipt. Cloud hosting is optional.

Additional independent real-student data, production-level security/scalability, and broader real-device model quality evaluation are future work; the current MVP is not an institutional production deployment.



### Batch B follow-up

[Additional anonymized student-origin evidence and refined support](STUDENT-FIELD-B-EVALUATION.md) is included with the model unchanged. 132 Node tests passed locally; 49/50 same-case classification regression (not independent), one manual review. The original frozen scores remain documented. Refresh the demo on the final build and keep the report/poster aligned with the evidence.

The previous batch B evaluation was pinned to application commit `db3b1434725c012c79881f78dce285ff9a315bd8`. Code CI [run 53013246574](https://github.com/3latw/JUST-Smart-Support-3fast/actions/runs/53013246574) completed successfully: SQLite, PostgreSQL, Docker, machine-learning and Postman (5/5). The report and poster distinguish frozen results from the same-case refinement.

### Official contact feature and current submission revision

The final report and poster now document official, direct contact lookup and recent conversational follow-ups. They are aligned with the fixed [application revision](https://github.com/3latw/JUST-Smart-Support-3fast/commit/eb53728457536ea2bfda401fc94daad7b4f24437) and its [passing 5-job CI run](https://github.com/3latw/JUST-Smart-Support-3fast/actions/runs/53020451578). The full repository snapshot containing these documentation updates can be submitted as an immutable commit link. The directory is a reviewed partial snapshot, not a live university-wide roster. Before recording, test a named instructor or department followed by a short “his email” question; compare the answer to the official source.

### Latest application knowledge expansion

The latest code contains the expanded source knowledge documented in [SITE-KNOWLEDGE-EXPANSION.md](SITE-KNOWLEDGE-EXPANSION.md) and passed 143 local Node.js tests. Code revision [`eafd5b82aebf653fcf69ae006a32ff9dd6ec5d15`](https://github.com/3latw/JUST-Smart-Support-3fast/commit/eafd5b82aebf653fcf69ae006a32ff9dd6ec5d15) and [CI run 53052533633](https://github.com/3latw/JUST-Smart-Support-3fast/actions/runs/53052533633) (all five jobs passed). The existing report PDF/Word and poster now reflect the expanded source snapshot. The English and Arabic defence presentations have also been updated in the presentation workspace. The team still needs to record the final MP4, sign/submit the official deliverables and verify the demonstrated version on their own device.

