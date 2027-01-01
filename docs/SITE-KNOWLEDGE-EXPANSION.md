# Expanded official university knowledge — 1 January 2027

## Coverage and source review

The independent JUST Smart Support prototype now includes **78 additional bilingual records linked to 25 distinct official public university references**. The records contain original, short Arabic and English summaries and navigation steps, not copies of site pages. The source catalogue in [site-knowledge-data.js](../server/site-knowledge-data.js) distinguishes reviewed PDFs, indexed official page excerpts, indexed FAQs and dated notices. Some official web pages reject automated requests; indexed excerpts are used only when they support the documented facts, otherwise no rule or value is invented. The [generated source inventory](UNIVERSITY-SOURCES.md) gives the public URLs and review dates.

Coverage includes:
- Admission, unified admission, applications, transfer, course equivalency, and program changes.
- Course registration, changing sections, deleting courses, plans, electives, remaining credits, course evaluation, exam requests, registrar appointments, placement tests and student documents.
- ITCC troubleshooting: printers, scanners, keyboard/mouse, projector, black screen, wired network, campus PCs, university credentials and Outlook.
- E-learning login, university email location, previous semesters and Moodle mobile login.
- Smart student ID photo rejection, temporary ID, collection, replacement, work-study, merit awards, university loans, lost-and-found.
- Library catalogue, EDS, database list, renewal, fines, lost books, copying and hours.
- International student office, residence guidance and mobility, dated CS plan information, IT graduate plans and international fees.

The earlier university records, public professional contact directory and case database are retained. The bilingual example bank has **565** entries (409 previously + 156 new). These are constructed examples, not 565 student complaints, and no additional classifier training or student-data collection took place.

## Assistant flow

The normalized request and recent user-turn context are matched locally. Exact aliases or required service/intent groups, with inverse-document-frequency token evidence for ranking, select a reviewed answer only above an ambiguity margin. The selected record's response and source links are returned directly, marked verified university knowledge. No Ollama inference or web request is needed for a confident match. If an administrator-approved document supersedes the guidance, the approved document takes precedence. Unknown or conflicting requests continue through the pre-existing assistant and ticket workflow.

The existing Qwen 2.5 1.5B model remains unchanged. This is retrieval augmentation, not training or fine-tuning the LLM. No new model or infrastructure is required.

## Limits

The source snapshot is partial, not a live university-wide crawl, complete faculty directory or replacement for the university portal. Rules, fees, office holders, links, menus and announcements can change. The assistant links official sources for checking current information; no personal grades, current account status, available seats, private identifiers or other authenticated records are acquired. Source updates need manual review and a new application release. A request outside the reviewed records may require human support. The examples and tests measure deterministic covered behavior, not overall real-world accuracy.

## Local reproduction and verification

Run `npm run docs` and `npm run check` on Node.js 24. On 1 January 2027, all **143** Node.js tests passed locally (including the existing 138 plus five new tests). The new tests exercise 156 bilingual aliases end to end, 16 alternate phrasing regression cases, eight negative controls, short source follow-ups, approved-document precedence and an authenticated HTTP NDJSON assistant response without a model call. The original question-bank coverage test also exercises the expanded bank. These are authored regression and coverage tests, not independently sampled accuracy results or a new performance benchmark on student hardware.

Code revision [`eafd5b82aebf653fcf69ae006a32ff9dd6ec5d15`](https://github.com/3latw/JUST-Smart-Support-3fast/commit/eafd5b82aebf653fcf69ae006a32ff9dd6ec5d15) and [CI run 53052533633](https://github.com/3latw/JUST-Smart-Support-3fast/actions/runs/53052533633) (all five jobs passed). The final [PDF report](GP-2026-032_Report.pdf), [editable report](GP-2026-032_Report.docx) and [poster](JUST_Smart_Support_Poster.pdf) document this expanded revision. The English and Arabic defence presentations were updated separately in the presentation workspace.
