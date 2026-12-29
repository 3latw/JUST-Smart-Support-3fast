"""Restore a copy of the included synthetic MLflow snapshot for local inspection.

MLflow stores absolute artifact URIs. Only those location fields are rebased in
the restored SQLite copy; original run IDs, parameters, metrics and models are
preserved. Never run this on a live or existing tracking database.
"""
import argparse
import json
import sqlite3
from pathlib import Path
from zipfile import ZipFile

ROOT = Path(__file__).resolve().parent


def restore(archive, destination):
    destination = Path(destination).resolve()
    if destination.exists() and (not destination.is_dir() or any(destination.iterdir())):
        raise ValueError("Destination must be empty; use a new folder to preserve existing runs")
    destination.mkdir(parents=True, exist_ok=True)
    with ZipFile(archive) as z:
        for entry in z.infolist():
            target = (destination / entry.filename).resolve()
            if not target.is_relative_to(destination):
                raise ValueError("Unsafe archive member")
        z.extractall(destination)
    index = json.loads((destination / "mlflow-runs.json").read_text(encoding="utf-8"))
    if index["sources"] != {"synthetic": index["records"]}:
        raise ValueError("This public snapshot must contain synthetic data only")
    db_path = destination / "mlflow.db"
    with sqlite3.connect(db_path) as db:
        previous = db.execute(
            "SELECT artifact_location FROM experiments WHERE experiment_id=?",
            (index["experiment_id"],),
        ).fetchone()[0].rstrip("/")
        current = (destination / "artifacts").as_uri()
        expected_ids = {r["run_id"] for r in index["runs"]}
        actual_ids = {r[0] for r in db.execute(
            "SELECT run_uuid FROM runs WHERE experiment_id=?", (index["experiment_id"],)
        )}
        if actual_ids != expected_ids:
            raise ValueError("Run IDs do not match the snapshot index")
        for table, column in (("experiments", "artifact_location"), ("runs", "artifact_uri"),
                              ("logged_models", "artifact_location")):
            # Fixed, version-pinned schema identifiers; bound values, prefix only.
            db.execute(
                f"UPDATE {table} SET {column}=? || substr({column}, ?) "
                f"WHERE {column}=? OR substr({column}, 1, ?)=?",
                (current, len(previous) + 1, previous, len(previous) + 1, previous + "/"),
            )
    print("Restored original run IDs and model artifacts; only local artifact locations changed.")
    print("MLflow database:", db_path)
    print("Open with: mlflow ui --backend-store-uri sqlite:///" + db_path.as_posix() + " --host 127.0.0.1 --port 5000")


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--archive", default=str(ROOT / "evidence" / "mlflow-snapshot.zip"))
    parser.add_argument("--destination", default=str(ROOT / "tracking-baseline"))
    args = parser.parse_args()
    restore(args.archive, args.destination)
