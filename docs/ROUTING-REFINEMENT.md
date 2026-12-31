# Ticket routing refinement — build gp2-jwt-rest-8

## Implementation
- Protected Arabic mental-health phrases now recognize definite articles, prepositions and inflected forms, including requests for counseling or psychological support. English psychological support is recognized; academic counseling and ordinary Arabic expressions of desire such as "نفسي أسجل مادة" are not treated as protected merely by that word. An explicitly selected protected category remains protected even if the description is vague. Protected text takes precedence over ordinary requests, does not invoke Ollama priority assessment, and is not offered an unrelated FAQ answer.
- Independent additive clauses with different department signals trigger `classificationSource: multiple-requests` and `possibleCategories`. The server keeps the ticket in General Review even if the student confirms one ordinary category. The UI displays candidate categories and suggests separate tickets; it does not automatically duplicate the ticket or mark an entire multi-issue request resolved from a single FAQ. The audit event records the candidates.
- Additional bilingual phrase groups recognize enrollment changes, assessments, login/network/software/mail failures, charges, schedule changes, activities/housing, and building maintenance. Strong distinct evidence can route directly; conflicting, vague and weak descriptions still require review. Model weights and original training evidence are unchanged.

## Repeated and new evaluations

| Dataset / measure | Before refinement | Final |
|---|---:|---:|
| Same inspected 80 prompts, category matches | 66/80 (82.5%) | 79/80 (98.75%) |
| Same 80, automatically routed correctly | 17/80 | 70/80 |
| Same 80, automatic routing errors | 0 | 0 |
| Same 80, human review | 63/80 | 10/80 |
| Same 8 separate policy probes | 6/8 | 8/8 |
| Same inspected 60 student-origin examples | 58/60 | 58/60 |

**The 80 prompts and related errors were inspected while refining the rules: this is a tuned regression, not independent holdout accuracy.** One ordinary category mismatch on the same 80 remains assigned to General Review.

An additional 32 authored prompts and ten policy cases were frozen after the initial refinement: 28/32 category matches, 15/32 correct automatic routes, zero incorrect automatic routes, 17 review-required, and 9/10 policy checks. The missed mixed Arabic login/finance request prompted a follow-up refinement. Re-running the same 32+10 after that change yielded the same ordinary counts and 10/10 policy checks; the original failure is preserved. The initial intermediate source is identified by hashes in its evidence, and was not separately published as a release.

A final small frozen smoke benchmark of 16 new authored Arabic/English prompts and six policy cases then gave 16/16 correct categories, 12/16 correct automatic routes, four manual reviews, and 6/6 policy checks. The authored examples are fictional and have not been independently adjudicated or collected from students. These limited tests do not establish 100% performance on future requests.

## Access and verification
129 automated Node.js tests passed, including HTTP-level tests proving that a General Review employee cannot retrieve or list a new Arabic counseling ticket, the assigned counseling employee can read it, a protected request cannot be transferred to General Review, explicit protected selection is preserved, and multi-issue ticket creation stores both categories while suppressing misleading FAQ resolution. The existing role policy still permits the global administrator to access all departments; no new administrator authorization model was introduced. Existing database records were not automatically reclassified. A site operator should review older misrouted sensitive tickets under authorized access. The JavaScript UI syntax and HTTP behavior were tested; real browser UI automation could not run because the local Chromium executable was missing, so visual browser verification remains.

## Evidence and reproducibility
- [Original 80-case evidence](../ml/evidence/fresh-authored-results.json); [same-case refined regression](../ml/evidence/routing-v2-regression-results.json); [MLflow run](../ml/evidence/routing-v2-regression-mlflow.json).
- [32 new cases](../ml/evidence/routing-v2-fresh-evaluation.json); [initial before-follow-up result](../ml/evidence/routing-v2-fresh-results.json); [initial MLflow run](../ml/evidence/routing-v2-fresh-mlflow.json); [follow-up regression](../ml/evidence/routing-v2-followup-regression-results.json); [regression MLflow run](../ml/evidence/routing-v2-followup-regression-mlflow.json).
- [Final small frozen dataset](../ml/evidence/routing-v2-final-evaluation.json); [results](../ml/evidence/routing-v2-final-results.json); [MLflow run](../ml/evidence/routing-v2-final-mlflow.json).

```sh
mkdir -p work
node scripts/fresh-evaluation.js ml/evidence/fresh-authored-evaluation.json work/routing-regression.json --regression
node scripts/fresh-evaluation.js ml/evidence/routing-v2-fresh-evaluation.json work/routing-followup.json --regression
node scripts/fresh-evaluation.js ml/evidence/routing-v2-final-evaluation.json work/routing-final.json
python ml/log_fresh_evaluation.py --result work/routing-final.json --output work/routing-final-run.json
npm run check
```

The original synthetic test-set result remains 89.06%, the historical actual-student-origin SVM evaluation 48.33%, and the earlier tuned 60-example result 96.67%. No new model training or real-student study was performed. All reported automatic routing accuracies are conditional on the accepted cases, not all prompts.
