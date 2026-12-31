# Dataset and machine learning experiments

The original development/training dataset has **960 synthetic records**, 120 per category and 480 per language. The released model was trained only on that corpus. A separate **60 de-identified Arabic student-origin examples** (team-confirmed provenance and permission) and actual evaluation/mixed-training run evidence were added on 31 December 2026; see [field evaluation](../docs/STUDENT-FIELD-EVALUATION.md). It is a development corpus, not a completed field study. Sources and consent are explicit CSV columns; do not replace those labels with claims that examples came from students.

## Reproduce

Python 3.12 is used for the recorded experiment, with MLflow 3.19.0 tracking all three candidate runs. Training is optional for running the app: the portable trained artifact ships with the repository and executes in Node.js without Python.

```sh
python -m venv .venv
# Windows PowerShell: .venv/Scripts/Activate.ps1
# Linux/macOS: source .venv/bin/activate
python -m pip install -r ml/requirements.txt
python -m unittest discover -s ml -p test_pipeline.py
python ml/generate_demo.py
python ml/train.py
python ml/verify_tracking.py
python ml/plot_results.py
npm run check
```

The text pipeline applies Unicode normalization, Arabic diacritic/tatweel removal, Alef/Ya normalization, lowercasing and punctuation/whitespace normalization. Character TF-IDF uses 3–5 grams, sublinear term frequency, L2 normalization and at most 12,000 features. No external service receives training records.

Twenty bilingual scenario groups per category yield 160 groups. Each has Arabic/English variants. A fixed random seed assigns groups per category to 60% training, 20% validation and 20% test: 576/192/192 records. Translation and wording variants of one scenario stay together. TF-IDF is fit only on training. Validation Macro-F1 selects among Naive Bayes, Logistic Regression and linear SVM. The model is not refit after the final test evaluation.

The validation set also selects a score-margin threshold targeting at least 90% accepted-label accuracy while maximizing coverage. The confidence value is `1-exp(-top_score_margin)`, **not a calibrated probability**. Unknown vocabulary, a missing model or inadequate margin produces human review. A student-confirmed correction is recorded and may route to the selected category's department. Academic requests use the same category-to-department mapping as other categories.

- [Measured classifier comparison](artifacts/comparison.md)
- [All metrics, per-class precision/recall/F1 and confusion matrices](artifacts/evaluation.json)
- [Group and record split manifests](artifacts/split-manifest.json)
- [Comparison figure](artifacts/model-comparison.png)
- [Confusion matrices](artifacts/confusion-matrices.png)

The portable JSON includes vocabulary, IDF and linear classifier parameters. Node tests verify predicted labels and score margins against held-out scikit-learn fixtures. The artifact is trusted repository code; it is never accepted from students.

## MLflow tracking and submission evidence

Every invocation of `ml/train.py` records three independent runs in the local experiment **JUST Smart Support - ticket classification**. Each run logs the classifier and TF-IDF parameters, grouped split sizes, normalized dataset hash, validation and held-out test metrics, full classification reports/confusion matrices, and a fitted scikit-learn pipeline (vectorizer + classifier). Actual saved models are reloaded and tested against the held-out predictions. The selected run also logs the Node.js portable model, its SHA-256, the confidence threshold, and the split and parity artifacts. Selection is by validation Macro-F1 only.

### View the original, verified runs without retraining

The public baseline snapshot contains the three actual synthetic-only runs from 29 December 2026, including the MLflow SQLite database and the model/artifact files. This is not a dummy or reconstructed run list. [Run IDs and metrics](evidence/mlflow-runs.json) and [complete tracking snapshot](evidence/mlflow-snapshot.zip) are committed. Restore to a separate folder (the script updates only local artifact paths in the copied database, preserving run IDs, metrics, parameters and model files):

```cmd
python -m venv .venv
.venv\Scripts\activate
python -m pip install -r ml/requirements.txt
python ml/restore_evidence.py
python ml/verify_tracking.py --index ml/evidence/mlflow-runs.json --tracking-dir ml/tracking-baseline
mlflow ui --backend-store-uri sqlite:///ml/tracking-baseline/mlflow.db --host 127.0.0.1 --port 5000
```

Open [http://127.0.0.1:5000](http://127.0.0.1:5000) and select the experiment, then compare the three runs. The baseline restore refuses to overwrite a nonempty destination. To restore elsewhere, pass `--destination` and use the database URI printed by the script. Close the UI with Ctrl+C. Only load models from trusted artifacts; pickle-based model formats can execute code.

For new experiments, run `python ml/train.py` and `python ml/verify_tracking.py` followed by:

```cmd
mlflow ui --backend-store-uri sqlite:///ml/tracking/mlflow.db --host 127.0.0.1 --port 5000
```

The new run IDs are written to `ml/artifacts/mlflow-runs.json`; the original evidence under `ml/evidence/` is not overwritten. The local SQLite tracking stores and generated run index are Git-ignored. CI verifies the original snapshot, trains and verifies three fresh runs, checks Node.js parity, and uploads the synthetic-only tracking store and run evidence. Repeated training may lead to different byte-level model hashes across platforms; the shipped model is the exact exported model from the baseline selected run.

**Appendix B baseline runs (copy the IDs from the JSON index):**

| Classifier | Run ID | Validation Macro-F1 | Test accuracy | Test Macro-F1 | Selected |
|---|---|---:|---:|---:|---|
| Multinomial NB | `9ec9920ea3364862a806f8d40eff3b98` | 0.8392 | 0.8802 | 0.8773 | No |
| Logistic regression | `32ce0915a23341bdad1269bf48f157a0` | 0.8799 | 0.8906 | 0.8882 | No |
| Linear SVM | `6d44d801a21741009d4c60f4e2520599` | 0.9011 | 0.8906 | 0.8883 | Yes |

The recorded baseline was executed from the working tree before publication, so MLflow’s automatic Git source tag names the preceding local commit. The actual executed source files match the submitted training code: SHA-256 of `train.py` is `f219b57f944c7b45c5442b90bbdf257b959fb981289fdc881ad2e7df901d595a` and SHA-256 of `tracking.py` is `6473547fc702ea0bcf15e8beafbe9da9e8ef0c2abb565f40d7048b3af1772d2c`.

The runtime uses the selected SVM JSON artifact, not an MLflow server. MLflow does not run when starting the website or asking Ollama questions. The snapshot contains only the synthetic development dataset's models and evidence; do not publish tracking data or exported models from private student examples.

## Collect actual examples

Students can use **Research example / شارك بمثال بحثي** in the application. Contributions are voluntary and omit account links. They require explicit permission and reject obvious emails, phone/ID patterns, credentials and detected health/counseling topics. Detection is incomplete: administrators must review names and indirect identifiers, correct labels and assign a non-identifying scenario group before approval.

The administrator exports approved rows under **Research data / بيانات البحث**. The file matches [collection-template.csv](data/collection-template.csv). Do not commit raw contributions or upload them to a public repository. Local `ml/data` files are ignored except the synthetic corpus and empty template.

Suggested questionnaire wording:

> المشاركة اختيارية. اكتب مشكلة جامعية شائعة بصياغتك، دون اسم أو رقم جامعي أو هاتف أو بريد أو بيانات صحية أو نفسية. اختر الفئة والأولوية والقسم واللغة. بالموافقة تسمح باستخدام النص المنقح في بحث المشروع وتدريب النظام. لا تكتب مشكلة تتطلب مساعدة طارئة في هذا النموذج.

Have two team members review labels where possible; resolve disagreements, group near-duplicates and translations, then collect an independent student test set. The exact field-study protocol, number of respondents and approval are team/supervisor inputs, not fabricated results.

To train with reviewed examples in a local ignored file:

```sh
python ml/train.py --data ml/data/synthetic.csv ml/data/student-examples.csv --output work/private-training --tracking-dir work/private-tracking
```

The validator requires eight general categories, ar/en, the four priorities, an explicit source, student permission and scenario groups. It rejects duplicate normalized descriptions assigned to different groups and groups with conflicting category labels. Current synthetic groups encode variants but cannot establish the diversity of real student wording. Treat the published benchmark as development evidence until a separate student evaluation is performed.

## Similarity thresholds

Ticket duplicate lookup uses character TF-IDF/cosine with a 0.4 threshold; incident review uses a 0.25 hybrid heuristic with normalized descriptions and shared issue signals; FAQ retrieval uses 0.3. They are documented initial development settings, not validated production optima. Review positive and negative real examples with the supervisor before deployment. Linking incidents always requires a human; FAQ success always requires student confirmation.

### Hybrid runtime regression
The deployed model artifact is unchanged. See [the tuned 60-case hybrid regression](../docs/STUDENT-FIELD-EVALUATION.md#5-hybrid-routing-refinement-same-case-regression) and [separate logged MLflow run](evidence/student-field-hybrid-mlflow.json). The 96.67% score is not independent student test accuracy.

### Frozen authored bilingual evaluation
See [new benchmark protocol, reproduction and limitations](../docs/FRESH-CLASSIFIER-EVALUATION.md), [dataset](evidence/fresh-authored-evaluation.json), [metrics](evidence/fresh-authored-results.json) and [verified MLflow run](evidence/fresh-authored-mlflow.json). This is evaluation-only on 80 newly authored prompts, plus eight separate routing checks, not training or actual-student data collection.

### Routing refinement evaluation
See [routing refinement](../docs/ROUTING-REFINEMENT.md) for the four verified MLflow experiment-run records (tuned 80-case regression, initial 32-case benchmark, follow-up regression, and final 16-case frozen authored smoke benchmark). The model artifact was unchanged.


## Batch B: before and after inspected development refinement

50 additional team-reported student-origin examples were initially evaluated using frozen runtime and weights, then inspected to refine service-intent rules and bilingual guidance. 110 student-origin examples total, with unchanged 960-example synthetic training corpus. Frozen hybrid 29/50; post-inspection replay 49/50 (not a holdout); rule priority 17/50 to 30/50. No model training. Separate actual MLflow run IDs and reproduction commands: [batch B evidence](../docs/STUDENT-FIELD-B-EVALUATION.md).
