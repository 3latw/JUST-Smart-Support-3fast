# Student-origin ticket dataset and evaluation — 31 December 2026

The project team supplied 60 Arabic ticket examples and confirmed that they originated with actual students and that de-identified use/publication is permitted. Provenance and permission are team-reported; the original records, distinct participant count and individual consent forms were not independently verified. The public copy uses newly assigned anonymous IDs and omits original ticket IDs, personal identifiers, exact private grades, health details and selected location/timing details. Some wording was generalized. The texts are not imported into operational ticket accounts, and application statuses/titles are not used for classification. The reference priorities come from the supplied examples; categories were aligned with the application's eight-class taxonomy in one review. Further human adjudication would improve label quality.

## 1. Actual student-origin examples
| Reference category | Count |
|---|---:|
| Registration | 15 |
| Technical | 14 |
| Financial | 10 |
| Academic | 8 |
| Student affairs | 6 |
| Facilities | 5 |
| Scheduling | 2 |
| General | 0 |
| Total | 60 |

All 60 descriptions are Arabic, with 20 high, 21 medium and 19 low reference priorities; no critical examples. The initial development corpus remains 960 synthetic examples, with a balanced bilingual eight-category split. The combined experimental corpus has 1,020 records (960 synthetic and 60 student-origin). There are no general-class or English examples in the new intake, and these 60 should not be assumed to represent 60 distinct students.

## 2. Frozen deployed model: independent first evaluation
Before training on the new examples, the actual deployed Node.js SVM artifact (SHA-256 `d09cc9867112b64b6f442a057a8e46c8498885b7e5aa413e3a425f0aa2611543`) was tested on all 60 descriptions. No exact normalized full-text overlap was found in the synthetic corpus; semantic overlap cannot be excluded.

| Metric | Observed |
|---|---:|
| Overall category accuracy | 29/60 = 48.33% |
| Macro F1 (seven supported classes) | 47.36% |
| Automatically routed | 50/60 = 83.33% |
| Correct among automatically routed | 27/50 = 54.00% |
| Manual review | 10/60 |
| Rule-based priority agreement | 23/60 = 38.33% |

The prior **89.06%** accuracy is from the 192-record synthetic test split and is not student-origin accuracy. The new evaluation also identifies low confidence, misclassification of dialect expressions and one protected-routing false positive (the substring `طبي` in an application-related word); human review remains necessary. Rule-based priority agreement does not measure the separate live Ollama priority path. Reference urgency is not independently adjudicated.

- [De-identified reference descriptions](../ml/evidence/student-field-evaluation.json)
- [Measured 60-case results, confusion matrix and per-class metrics](../ml/evidence/student-field-results.json)
- [Actual MLflow evaluation run ID and logged metrics](../ml/evidence/student-field-mlflow.json)

## 3. Exploratory mixed-data training
After the frozen evaluation, trained all three candidate classifiers using the combined 1,020-record corpus, with the existing stratified scenario-group seed 42 split. Student-origin records: 36 in training, 9 in validation, and 15 in test. Combined split: 612 training, 219 validation, 189 test. The vectorizer is fitted on training data only. Model selection uses validation macro F1. The candidate runs use MLflow 3.19.0; saved fitted pipelines reproduced test predictions after reload.

| Classifier | Validation Macro F1 | Combined holdout accuracy | Combined holdout Macro F1 |
|---|---:|---:|---:|
| Multinomial NB | 0.8473 | 85.71% | 0.8516 |
| Logistic regression | 0.8689 | 91.01% | 0.9060 |
| Linear SVM (selected by validation) | 0.8830 | 90.48% | 0.8993 |

These are mixed test-set metrics; 174 of the 189 test examples are synthetic. On the SAME 15 student-origin test records, the original model classified 5/15 (33.33%) and the new experimental SVM classified 6/15 (40.00%). The candidate routed 14 automatically, only 6 correctly; the original routed 12, 5 correctly. The small student subset and previous all-60 baseline inspection make this an exploratory comparison, not a fresh independent confirmation.

**Deployment decision:** retain the original released model and its tracked immutable artifact, rather than promoting the candidate based on predominantly synthetic metrics. Additional varied, de-identified student examples, reliable dual label review, dedicated English/general cases and a newly collected independent student test set are needed. In particular, do not advertise 90.48% as real student accuracy. The candidate training run IDs and results are preserved in the exported [MLflow run index](../ml/evidence/mixed-student-experiment/mlflow-runs.json), [evaluation](../ml/evidence/mixed-student-experiment/evaluation.json), [split manifest](../ml/evidence/mixed-student-experiment/split-manifest.json), [original model on the 15-record slice](../ml/evidence/mixed-student-experiment/baseline-subset.json) and [candidate model on the same slice](../ml/evidence/mixed-student-experiment/candidate-subset.json). The experimental trained models and local tracking stores are not distributed publicly.

## 4. Reproduction
From the repository root using Node.js 24 and the pinned Python training dependencies:
```sh
node scripts/field-evaluation.js ml/evidence/student-field-evaluation.json work/field-results.json
python ml/log_field_evaluation.py --result work/field-results.json --output work/field-run.json
python ml/prepare_field_examples.py
python ml/train.py --data ml/data/synthetic.csv work/field-evaluation/field-evaluation.csv --output work/field-evaluation/mixed-candidate --tracking-dir work/field-evaluation/mixed-tracking
python ml/verify_tracking.py --index work/field-evaluation/mixed-candidate/mlflow-runs.json --tracking-dir work/field-evaluation/mixed-tracking --model work/field-evaluation/mixed-candidate/model.json
node scripts/field-evaluation.js ml/evidence/student-field-evaluation.json work/field-evaluation/candidate-subset.json work/field-evaluation/mixed-candidate/model.json work/field-evaluation/mixed-candidate/split-manifest.json
```
Reproduction creates new MLflow run IDs. Do not overwrite the deployed model or the synthetic baseline evidence. On a fresh checkout create the `work` directory before generating output files. Results are technical evaluation evidence, not real-user satisfaction results.

## 5. Hybrid routing refinement (same-case regression)

The production runtime now combines the original, unchanged linear SVM artifact with bilingual weighted domain phrase groups. A strong specific signal can override the SVM; conflicting signals, explicit multiple issues and vague descriptions require human review. Explicit medical and mental-health routing remains protected. Whole-word matching fixes the earlier false medical match inside the Arabic word for application. Rule evidence is not a calibrated probability; the API exposes the source and signal names and stores a zero confidence sentinel for rule-only overrides.

| Measure | Original historical SVM evaluation | Refined hybrid, SAME inspected 60 cases |
|---|---:|---:|
| Correct category | 29/60 (48.33%) | 58/60 (96.67%) |
| Correct automatically routed | 27/50 (54%) | 58/58 (100%) |
| Manual review | 10 | 2 |

**This is tuned regression evidence, not an independent test.** The 60 cases were inspected while refining domain cues, so the improvement does not estimate accuracy on future student requests. Both mismatched categories are routed to General Review. New Arabic and English descriptions, independent annotation and an untouched holdout remain necessary. The original synthetic model results and candidate-training run IDs are preserved. No additional model training is claimed.

Reproduce with `node scripts/field-evaluation.js ml/evidence/student-field-evaluation.json work/hybrid-results.json --hybrid`. Log a separate run using `python ml/log_field_evaluation.py --result work/hybrid-results.json --output work/hybrid-run.json --tracking-dir work/hybrid-tracking`.

[Measured regression results](../ml/evidence/student-field-hybrid-results.json) · [MLflow run and metrics](../ml/evidence/student-field-hybrid-mlflow.json). The MLflow record is tagged tuned-regression and does not represent new model training.

## 6. Newly authored bilingual frozen benchmark

A separate, post-freeze benchmark uses 80 fictional new prompts, balanced across Arabic/English and the eight ordinary categories, plus eight uncertainty/protected-routing probes. The hybrid classifier matched 66/80 (82.50%) versus 61/80 (76.25%) for the raw SVM of the frozen implementation. It automatically routed 17/80 correctly with zero incorrect automatic decisions, but sent 63/80 to review. The separate policy checks passed 6/8, exposing an Arabic combined-issue routing failure and an Arabic protected mental-health routing failure. See [new benchmark, evidence and limitations](FRESH-CLASSIFIER-EVALUATION.md). The authored prompts are not new real student responses or independently adjudicated field data.


## Subsequent student-origin batch (B)

The 60-case results above remain historical. 50 additional cases bring the collected student-origin count to 110 and the collected total to 1,070; the shipped SVM was trained on 960 synthetic examples. [Batch B frozen evaluation, post-inspection refinement and evidence](STUDENT-FIELD-B-EVALUATION.md) distinguishes 29/50 frozen hybrid accuracy from 49/50 tuned same-case regression. No new training.
