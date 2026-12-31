# Frozen classifier: newly authored bilingual evaluation

## Protocol (31 December 2026)

The deployed implementation was frozen at commit `de02999912d66603cd6f995c83974acaa39a1f6e`, before writing any benchmark examples. The dataset contains 80 newly authored fictional university inquiries (40 Arabic, 40 English; 10 per category, 40 paired scenario groups). A further eight cases test uncertain and protected routing separately. Reference categories, expected departments and the source-file hashes were recorded before inference. No labels, code, model or thresholds were adjusted after inspecting predictions.

**Provenance:** the assistant authored these examples, not actual students. The assistant had previous project context; labels were not independently adjudicated. The benchmark is new to the frozen classifier, not an independently collected field study or blinded external assessment. Exact normalized descriptions did not overlap the 960 synthetic training-corpus records or the 60 earlier field examples; semantic overlap is possible.

The comparator is the **raw SVM path of the same frozen implementation**, including the protected-word fix, not the historical executable before that fix. The hybrid runtime uses the same unchanged model artifact. This comparison isolates runtime routing logic; it is not additional ML model training.

## Measured results

| Measure | Raw SVM | Hybrid |
|---|---:|---:|
| Overall category correct | 61/80 | 66/80 |
| Overall category accuracy | 76.25% | 82.50% |
| Macro F1 | 0.7560 | 0.8229 |
| Arabic category accuracy | 28/40 (70%) | 31/40 (77.5%) |
| English category accuracy | 33/40 (82.5%) | 35/40 (87.5%) |
| Correct automatic department decisions | 57/70 | 17/17 |
| Automatic department accuracy (conditional) | 81.43% | 100% |
| Automatic routing coverage | 70/80 (87.5%) | 17/80 (21.25%) |
| Incorrect automatic routes | 13 | 0 |
| Manual review | 10/80 | 63/80 |

Hybrid classification improves by 5 correct categories (6.25 percentage points) and reduces incorrect automatic routes on these examples, but at the substantial cost of human review. **Do not describe 17/17 as 100% accuracy on all 80 cases.** Of 63 review-required requests, 14 had wrong category suggestions and 49 had correct suggestions but insufficient routing evidence. General-category requests are intentionally eligible for General Review.

| Category | Hybrid correct / 10 |
|---|---:|
| Registration | 6 |
| Academic | 10 |
| Technical | 7 |
| Financial | 8 |
| Scheduling | 9 |
| Student affairs | 7 |
| Facilities | 10 |
| General | 9 |

Full per-class precision, recall, F1, confusion matrices, routing/review decisions and language-specific metrics are included in the machine-readable evidence.

## Separate uncertainty/protected-routing checks

6/8 matched the expected routing policy. Three of four protected cases reached the correct restricted department and required human review. The Arabic request for psychological support was sent to General Review instead of the restricted mental-health department; this is a privacy-sensitive failure requiring a fix and subsequent fresh validation. Of four vague or multi-topic checks, three matched; one mixed Arabic academic/system request was automatically routed to Academic instead of General Review. These defects are preserved in the result; they were not tuned away to make the evaluation pass.

## Evidence and reproduction

- [Frozen authored examples and hashes](../ml/evidence/fresh-authored-evaluation.json)
- [Executed results](../ml/evidence/fresh-authored-results.json)
- [Verified MLflow run ID and metrics](../ml/evidence/fresh-authored-mlflow.json)

```sh
mkdir -p work
node scripts/fresh-evaluation.js ml/evidence/fresh-authored-evaluation.json work/fresh-results.json
python ml/log_fresh_evaluation.py --result work/fresh-results.json --output work/fresh-run.json
```

Hash checks reject a changed classifier, domain rules or model. Reproduction against the frozen source should give the same predictions; timestamps and MLflow run IDs change. This is an evaluation-only run and does not change the original synthetic-holdout results (89.06%), the original student-origin evaluation (48.33%) or the tuned same-60 regression (96.67%). A new de-identified student-origin collection, independent labels, and follow-up validation of the privacy and routing gaps remain necessary.

## Follow-up
The two observed policy defects and conservative routing were addressed in build gp2-jwt-rest-8. See [routing refinement and regression evidence](ROUTING-REFINEMENT.md). The original pre-refinement results above remain unchanged, and subsequent tuned results must not be reported as independent accuracy.
