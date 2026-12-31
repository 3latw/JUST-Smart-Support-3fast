# Additional student-origin complaints (batch B) — frozen evaluation and refinement

## Data and provenance

The team reported a second batch of 50 Arabic descriptions collected from actual students and authorized public use after de-identification. The previous 60 and the new 50 make **110 student-origin examples**, not a count of distinct people. The training corpus remains 960 synthetic bilingual descriptions (1,070 collected examples in total). Anonymized identifiers, generalized potentially identifying circumstances, no student numbers, names, personal contacts or original ticket status. Consent and origin are team-reported, not independently audited. Primary labels were mapped before initial inference; ambiguity is possible. No exact normalized overlap with earlier corpora was detected; semantic overlap and repeated participants cannot be excluded.

## Before refinement (frozen at d09fb671161aebd70353366311f235f249e6b27b)

| Metric | Raw SVM | Released hybrid |
|---|---:|---:|
| Category matches | 27/50 (54%) | 29/50 (58%) |
| Macro F1 (supported classes) | 55.42% | 52.57% |
| Correct automatic routes / all accepted | 23/41 | 15/18 |
| Incorrect automatic routes | 18 | 3 |
| Manual review | 9 | 32 |
| Rule priority agreement | 17/50 | 17/50 |

The frozen hybrid result is the evaluation on newly collected wording **before** examining the errors. The final model weights have not changed.

12 predetermined cases additionally ran with genuine local Qwen2.5:1.5B (CPU): 12/12 nonempty HTTP 200, 11 local-AI replies and one clarification. A single AI-assisted content review found 2 adequate, 9 partial and 1 off-topic. Priority predictions agreed on 4/12, compared with rules alone 6/12. This is not independent human quality validation.

## After inspection (development regression, not independent)

The errors motivated a lightweight bilingual service-intent layer and bounded guidance (waitlists, training registration, exam software, financial clearance, damaged facilities, housing and more). The existing SVM remains active; protected routing and unrelated multi-request review are preserved. Recognized service problems receive relevant local guidance, not unchecked model-generated additions; unclear queries retain the existing assistant workflow and Ollama. The small model was also inconsistent when assessing priority for known intents, so those use auditable rule suggestions. Staff can still adjust priority.

| Metric | Frozen | Refined on the SAME 50 |
|---|---:|---:|
| Category matches | 29/50 (58%) | 49/50 (98%) |
| Correct automatic routes / accepted | 15/18 | 49/49 |
| Incorrect automatic routes | 3 | 0 |
| Manual review | 32 | 1 |
| Rule priority agreement | 17/50 (34%) | 30/50 (60%) |

The ambiguous housing/fee case remains for manual review. The regression generated 50 nonempty offline assistant responses, including 48 student-informed service guides. The 12-case API replay produced 12/12 nonempty service-guide responses, with 8/12 rule priority agreement and no model calls for the known-case guidance or priority. This improves speed and avoids irrelevant generation; it is **not** 12 successful generative responses or proof that all advice was correct. A separate open-ended programming query still returned a real local AI response (but did not include the requested example). No new model training. 132 Node tests passed, including 12 authored bilingual paraphrases and explicit privacy/ambiguity tests.

The 98% result measures reuse of inspected development cases, **not performance on independent future students**. More untouched student examples and independent label/answer review are needed. The old first-batch same-case 58/60 remains separate from its original frozen 29/60.

## Evidence and reproduction

- [De-identified batch B](../ml/evidence/field-b-evaluation.json)
- [Frozen results](../ml/evidence/field-b-results.json) · [MLflow](../ml/evidence/field-b-mlflow.json)
- [Frozen live Ollama](../ml/evidence/field-b-ollama-results.json) · [MLflow](../ml/evidence/field-b-ollama-mlflow.json)
- [Refined development replay](../ml/evidence/field-b-refinement-results.json) · [MLflow](../ml/evidence/field-b-refinement-mlflow.json)
- [Refined live replay](../ml/evidence/field-b-refinement-live-results.json) · [MLflow](../ml/evidence/field-b-refinement-live-mlflow.json)
- [Intermediate priority replay before guard](../ml/evidence/field-b-refinement-live-before-priority-guard-results.json) · [Local AI fallback probe](../ml/evidence/field-b-refinement-fallback.json)

Run from the repo root with Node 24+:

```sh
node scripts/field-b-refinement.js work/field-b-refinement-results.json
node --test tests/field-support.test.js
npm run check
# With qwen2.5:1.5b installed and running locally (optional live replay):
node scripts/field-b-refinement-live.js work/field-b-refinement-live-results.json
# With requirements installed, log the replay to MLflow:
python ml/log_field_b_refinement.py --result work/field-b-refinement-results.json --output work/field-b-refinement-mlflow.json
```

For the original frozen evaluation, use a separate checkout/worktree of the frozen commit above, copy the batch file and frozen evaluator scripts from the current version, and run `node scripts/field-b-evaluation.js`. The script refuses changed runtime or model hashes. Live evaluation is optional, with loopback-only Ollama. These scripts write evaluation artifacts, never production tickets.

All advice is general support guidance, not a verified approval, university-specific deadline or confirmation of account actions. The system must not ask for credentials or disclose protected records.
