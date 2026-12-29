"""Verify the actual local MLflow runs and selected portable model."""
import argparse
import json
import tempfile
from pathlib import Path
import mlflow
from tracking import DEFAULT_TRACKING_DIR, EXPERIMENT, file_sha256, tracking_uri

ROOT = Path(__file__).resolve().parent


def verify(index_path, directory, portable_model):
    index = json.loads(Path(index_path).read_text(encoding="utf-8"))
    mlflow.set_tracking_uri(tracking_uri(directory))
    client = mlflow.MlflowClient()
    experiment = client.get_experiment(index["experiment_id"])
    assert experiment.name == EXPERIMENT == index["experiment"]
    assert {r["classifier"] for r in index["runs"]} == {"naive_bayes", "logistic_regression", "linear_svm"}
    assert len({r["run_id"] for r in index["runs"]}) == 3
    best = max(index["runs"], key=lambda r: (r["validation_macro_f1"], r["classifier"]))
    assert best["run_id"] == index["selected_run_id"] and best["classifier"] == index["selected_model"]
    assert file_sha256(portable_model) == index["portable_model_sha256"]
    with tempfile.TemporaryDirectory() as downloads:
        for row in index["runs"]:
            run = client.get_run(row["run_id"])
            assert run.info.status == "FINISHED"
            assert run.info.experiment_id == index["experiment_id"]
            assert run.data.tags["training_batch"] == index["batch_id"]
            assert run.data.tags["selected"] == str(row["selected"]).lower()
            for key in ("validation_accuracy", "validation_macro_f1", "test_accuracy", "test_macro_f1"):
                assert abs(run.data.metrics[key] - row[key]) < 1e-10
            assert run.data.metrics["model_reload_prediction_match"] == 1
            assert int(run.data.params["records"]) == index["records"]
            assert "classifier_" + ("alpha" if row["classifier"] == "naive_bayes" else "C") in run.data.params
            assert json.loads(run.data.params["dataset_sha256"]) == index["input_sha256"]
            metrics_path = client.download_artifacts(row["run_id"], "evaluation/metrics-and-confusion-matrices.json", downloads)
            metrics = json.loads(Path(metrics_path).read_text(encoding="utf-8"))
            assert metrics["test"]["macro_f1"] == row["test_macro_f1"]
            # Confirm the model is registered in tracking and loadable from its real artifact.
            model = client.get_logged_model(row["model_uri"].split("/")[-1])
            assert model.source_run_id == row["run_id"]
            loaded = mlflow.sklearn.load_model(row["model_uri"])
            assert len(loaded.predict(["university registration question"])) == 1
            if row["selected"]:
                model_path = client.download_artifacts(row["run_id"], "deployment/model.json", downloads)
                assert file_sha256(model_path) == index["portable_model_sha256"]
                assert run.data.params["portable_model_sha256"] == index["portable_model_sha256"]
            print(f"Verified {row['classifier']}: {row['run_id']} (FINISHED, metrics + parameters + model + artifacts)")
    print(f"Verified all 3 runs and selected portable model SHA-256: {index['portable_model_sha256']}")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--index", default=str(ROOT / "artifacts" / "mlflow-runs.json"))
    parser.add_argument("--tracking-dir", default=str(DEFAULT_TRACKING_DIR))
    parser.add_argument("--model", default=str(ROOT / "artifacts" / "model.json"))
    args = parser.parse_args()
    verify(args.index, args.tracking_dir, args.model)
