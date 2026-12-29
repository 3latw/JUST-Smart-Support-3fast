# GP2 functional acceptance test evidence

**Executed: 29 December 2026.** Tested application commit: [5dc68763b652d35e25cbf262d9ec0798c4b3a331](https://github.com/3latw/JUST-Smart-Support-3fast/commit/5dc68763b652d35e25cbf262d9ec0798c4b3a331).

## Method and scope

Automated, end-to-end **functional acceptance** test scenarios against the running Node.js application using the actual Chromium browser interface, Playwright 1.62.0, and an isolated temporary SQLite database with synthetic demo data. All application runtime files and the deployed SVM model were verified against the tested GitHub commit. Five independent account sessions were used: three students (one existing demo identity and two newly registered test identities), one Registration employee and one administrator. These were scripted synthetic accounts, **not five human test participants**. Browser UI interactions were used for account sign-in/registration, ticket submission, assistant, incident management, review, appointments, CSV export and logout; authenticated API reads additionally checked data persistence, role isolation and exact outcomes. No production database was opened or changed.

- Browser: Chromium 158.0.8127.0 (headless Linux); Node.js v24.24.0.
- Application: ollama-fast-incidents-review-5, deployed linear SVM.
- Local Ollama deliberately disabled in this test environment; assistant was exercised with built-in knowledge and source links. No claim about real Ollama response time, model quality or inference throughput.
- No external mail delivery; test account verification uses demo codes.

## Results

**8/8 passed; 0 failed in the final execution.** Zero uncaught browser page errors. Times below are actual automated scenario elapsed time, including UI waits; they are not human task-completion or survey measurements.

| Test ID | Scenario | Actual observation | Result | Automation seconds |
|---|---|---|---|---:|
| UAT-01 | Student A: login, assistant and first ticket | Incorrect password rejected; correct student ID accepted; RTL toggle and source-linked assistant reply; SVM registration ticket and attachment created. | PASS | 2.848 |
| UAT-02 | Student B: registration, ticket and ownership | New account verified with demo code; own registration ticket visible; other student's ticket denied (HTTP 404). | PASS | 2.591 |
| UAT-03 | Student C: third paraphrase and unrelated issue | Third independently verified account submitted a different wording of the registration issue and unrelated finance ticket; correctly assigned registration and finance. | PASS | 4.661 |
| UAT-04 | Registration staff: scope, group, reply and resolve | Staff sees only 3 in-scope tickets; full descriptions grouped; unrelated finance ticket denied; linked all three and sent one shared reply with closure. | PASS | 0.811 |
| UAT-05 | Student follow-up: replies, closure, rating and reopening | All three student accounts received the same reply and closure notifications; rating persisted and owner reopened one; unrelated finance request remained open. | PASS | 0.930 |
| UAT-06 | Admin review, responsive layout and session logout | Admin sees all four tickets; dashboard counts match actual state; responsive student view fits 390 px; logout invalidates access; no uncaught browser page errors. | PASS | 0.646 |
| UAT-07 | Student and staff: appointment approval | Student requested an appointment; the assigned Registration staff approved it; student UI and API showed approved status. | PASS | 0.298 |
| UAT-08 | Research contribution, review and CSV export | Synthetic example submitted with explicit consent; admin reviewed, approved, assigned scenario group and downloaded CSV. No real student data collected. | PASS | 0.482 |

## Shared incident evidence

Three separate students submitted these descriptions:

1. مش قادر أسجل مادة بسبب الشعبة مسكرة
2. ما بقدر أسجل المادة لأن الشعبة مغلقة
3. كل الشعب فل ومش ملاقي سكشن مفتوح

The Registration staff view suggested one group with all three full descriptions visible and a minimum heuristic similarity score of **52%**. A fourth unrelated duplicate tuition payment request was assigned to Finance and was absent from the Registration employee's scoped view. The employee reviewed and linked the three registration tickets, sent the same shared reply, and chose closure. Each student independently saw the correct reply and a closed ticket with notification. One subsequently rated and reopened their own ticket; the unrelated Finance ticket remained open. The admin dashboard then reported **4 total, 2 resolved, 2 unresolved, 3 linked to shared incidents**. The similarity score is a heuristic, not statistical confidence.

## Evidence captured from the actual browser

| Screenshot | Evidence |
|---|---|
| [UAT-01 Assistant](UAT-01-assistant.png) | Source-linked student assistant response (without live Ollama) |
| [UAT-03 Student tickets](UAT-03-student-tickets.png) | Registration and Finance ticket assignment |
| [UAT-04 Similar requests](UAT-04-three-matches.png) | Three distinct descriptions in one suggested group |
| [UAT-04 Resolved incident](UAT-04-incident-resolved.png) | Linked incident resolved from employee interface |
| [UAT-05 Student reply](UAT-05-student-reply.png) | Shared message on the student's own ticket |
| [UAT-06 Admin dashboard](UAT-06-admin-dashboard.png) | Actual measured request counters |
| [UAT-08 Research review](UAT-08-research-review.png) | Synthetic example approved by admin |
| [Machine-readable execution record](results.json) | Original final-run outcomes and timings |

## Reproduce

Run from the extracted repository (Node.js 24+ and Python 3.12 recommended):

```sh
python -m pip install playwright==1.62.0
python -m playwright install chromium
python scripts/acceptance-browser.py --output work/acceptance
```

To use an already installed compatible Chromium executable, add `--chromium "/path/to/chromium"`. The actual run used a locally installed Chromium 158 headless executable. The automated script starts an isolated server on a free loopback port, disables external AI/email and uses a fresh temporary SQLite file, then stops the server and writes screenshots and results under the output directory. A normal website launch does not require Playwright.

## Retest and limitations

Two initial harness runs required test-script corrections: the mobile layout deliberately hides the standalone logout button, so the retest uses the visible My account → Sign out path; CSV export returns a records array rather than a numeric count, so the final assertion checks its length. The application code was not changed for these corrections. All eight scenarios passed in a fresh final rerun.

These acceptance scenarios supplement the 104 automated Node.js tests. They do not constitute a five-person usability study, measure human satisfaction, verify real email delivery, test live Ollama latency, or certify every GP1 requirement. If the supervisor requires real participants, recruit them and record their actual consented results separately. A sample rating of five in the automated script is only a functional test input, not user feedback. The test's synthetic research example is not included in the training corpus.
