"""Local MLflow experiment tracking for the GP2 classifiers (not used at runtime)."""
import json
import hashlib
from pathlib import Path

import cloudpickle
import mlflow
import mlflow.sklearn
import numpy as np
import scipy
import sklearn
from mlflow.models import infer_signature
from sklearn.pipeline import Pipeline

EXPERIMENT = "JUST Smart Support - ticket classification"
DEFAULT_TRACKING_DIR = Path(__file__).resolve().parent / "tracking"


def tracking_uri(directory):
    return "sqlite:///" + (Path(directory).resolve() / "mlflow.db").as_posix()


def configure(directory):
    directory = Path(directory).resolve()
    directory.mkdir(parents=True, exist_ok=True)
    mlflow.set_tracking_uri(tracking_uri(directory))
    experiment = mlflow.get_experiment_by_name(EXPERIMENT)
    if experiment is None:
        experiment_id = mlflow.create_experiment(
            EXPERIMENT, artifact_location=(directory / "artifacts").as_uri()
        )
    else:
        experiment_id = experiment.experiment_id
    mlflow.set_experiment(experiment_id=experiment_id)
    return experiment_id


def file_sha256(path):
    return hashlib.sha256(Path(path).read_bytes()).hexdigest()


def log_candidate(classifier, vectorizer, result, normalized_test_texts, y_test, data_meta):
    """Log the fitted normalized-text pipeline, actual metrics, and split provenance."""
    mlflow.log_params({
        **data_meta,
        **{"tfidf_" + key: str(value) for key, value in vectorizer.get_params().items()},
        **{"classifier_" + key: str(value) for key, value in classifier.get_params().items()},
        "sklearn_version": sklearn.__version__,
        "mlflow_version": mlflow.__version__,
    })
    for split, metrics in result.items():
        macro = metrics["classification_report"]["macro avg"]
        mlflow.log_metrics({
            f"{split}_accuracy": metrics["accuracy"],
            f"{split}_macro_f1": metrics["macro_f1"],
            f"{split}_macro_precision": macro["precision"],
            f"{split}_macro_recall": macro["recall"],
        })
    mlflow.log_dict(result, "evaluation/metrics-and-confusion-matrices.json")
    pipeline = Pipeline([("tfidf", vectorizer), ("classifier", classifier)])
    # Signature uses a generic synthetic input, never a private student example.
    example = np.array(["university registration question"])
    logged = mlflow.sklearn.log_model(
        pipeline, name="classifier", signature=infer_signature(example, pipeline.predict(example)),
        serialization_format="cloudpickle",
        pip_requirements=[
            f"mlflow=={mlflow.__version__}", f"scikit-learn=={sklearn.__version__}",
            f"numpy=={np.__version__}", f"scipy=={scipy.__version__}",
            f"cloudpickle=={cloudpickle.__version__}",
        ],
        metadata={"input_contract": "One description per input, normalized by ml/train.py normalize()."},
    )
    # Load the actual saved model, rather than just trusting its metadata.
    restored = mlflow.sklearn.load_model(logged.model_uri)
    expected = pipeline.predict(normalized_test_texts)
    prediction_match = bool(np.array_equal(restored.predict(normalized_test_texts), expected))
    if not prediction_match:
        raise RuntimeError("Saved MLflow model did not reproduce test predictions")
    if abs(float((expected == y_test).mean()) - result["test"]["accuracy"]) > 1e-12:
        raise RuntimeError("Logged pipeline did not reproduce test accuracy")
    mlflow.log_metric("model_reload_prediction_match", 1)
    return logged.model_uri


def finish_batch(output, experiment_id, batch_id, runs, selected, threshold, report, shipped_model=None):
    """Link selection to the actual portable Node.js model and export an audit index."""
    client = mlflow.MlflowClient()
    selected_id = runs[selected]["run_id"]
    generated_sha = file_sha256(output / "model.json")
    for name, run in runs.items():
        run_id = run["run_id"]
        client.set_tag(run_id, "selected", str(name == selected).lower())
        client.set_tag(run_id, "selection_metric", "validation macro F1")
        if name == selected:
            client.log_param(run_id, "portable_model_sha256", generated_sha)
            client.log_metric(run_id, "confidence_threshold", threshold)
            for filename in ("model.json", "evaluation.json", "split-manifest.json",
                             "parity-fixtures.json", "comparison.md"):
                client.log_artifact(run_id, str(output / filename), "deployment")
    summary = {
        "experiment": EXPERIMENT,
        "experiment_id": experiment_id,
        "batch_id": batch_id,
        "mlflow_version": mlflow.__version__,
        "sklearn_version": sklearn.__version__,
        "records": report["records"],
        "sources": report["sources"],
        "input_sha256": report["input_sha256"],
        "selection_metric": report["selection_metric"],
        "selected_model": selected,
        "selected_run_id": selected_id,
        "portable_model_sha256": generated_sha,
        "runs": [{
            "classifier": name, **run,
            "status": client.get_run(run["run_id"]).info.status,
            "selected": name == selected,
            "validation_accuracy": report["results"][name]["validation"]["accuracy"],
            "validation_macro_f1": report["results"][name]["validation"]["macro_f1"],
            "test_accuracy": report["results"][name]["test"]["accuracy"],
            "test_macro_f1": report["results"][name]["test"]["macro_f1"],
        } for name, run in runs.items()],
        "limitation": report["limitation"],
    }
    if shipped_model is not None and Path(shipped_model).is_file():
        summary["existing_portable_model_sha256"] = file_sha256(shipped_model)
        summary["existing_portable_model_exact_match"] = summary["existing_portable_model_sha256"] == generated_sha
    (output / "mlflow-runs.json").write_text(
        json.dumps(summary, ensure_ascii=False, indent=2) + "\n", encoding="utf-8"
    )
    print(json.dumps(summary, ensure_ascii=False, indent=2))
    return summary
