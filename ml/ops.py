"""Keeps track of every training run, and lets a new model go live only when it is good enough.

Runs, models and training data are kept in ~/karachi-home-data, outside the project. See them with:
  python -m mlflow ui --backend-store-uri sqlite:///<home>/karachi-home-data/mlflow/mlflow.db
"""

import json
import logging
import os
import shutil
from datetime import datetime
from pathlib import Path

os.environ.setdefault("MLFLOW_DISABLE_TELEMETRY", "true")
os.environ.setdefault("DO_NOT_TRACK", "true")
import mlflow  # noqa: E402

logging.getLogger("mlflow").setLevel(logging.WARNING)

DATA = Path(os.environ.get("HOME_STUDIO_DATA", Path.home() / "karachi-home-data"))
LIVE = Path(__file__).parents[1] / "api" / "models"
SCORES = {"chat": "right", "photo": "test", "forecast": "wrong_12_months.Average"}  # what the versions of a model are compared by


def start(name, run, settings):
    """Starts writing down a run of the model called `name`."""
    home = DATA / "mlflow"
    home.mkdir(parents=True, exist_ok=True)
    mlflow.set_tracking_uri(f"sqlite:///{(home / 'mlflow.db').as_posix()}")
    if not mlflow.get_experiment_by_name(name):
        mlflow.create_experiment(name, artifact_location=(home / "files" / name).as_uri())
    mlflow.set_experiment(name)
    mlflow.start_run(run_name=run)
    mlflow.log_params(settings)


def release(name, files, card, problems):
    """Registers the model in the folder `files` as a new version. Without problems it becomes the live one ("champion")."""
    client, model = mlflow.MlflowClient(), f"karachi-home-{name}"
    if not client.search_registered_models(f"name = '{model}'"):
        client.create_registered_model(model)
    run = mlflow.active_run().info.run_id
    version = client.create_model_version(model, mlflow.get_artifact_uri("model"), run).version
    card = {"version": int(version), "trained": f"{datetime.now():%Y-%m-%d}", "run": run, **card}
    (files / "card.json").write_text(json.dumps(card, ensure_ascii=False), encoding="utf-8")
    mlflow.log_artifacts(str(files), "model")
    client.set_model_version_tag(model, version, "gate", "passed" if not problems else "; ".join(problems))
    mlflow.set_tag("gate", "passed" if not problems else "stopped")
    if problems:
        print(f"Version {version} doesn't go live: {'; '.join(problems)}")
    else:
        client.set_registered_model_alias(model, "champion", version)
        shutil.copytree(files, LIVE / name, dirs_exist_ok=True)
        print(f"Version {version} is live now.")
    mlflow.end_run()
    write_history(name)
    return not problems


def versions(name):
    """Every version of a model, the newest first."""
    return sorted(mlflow.MlflowClient().search_model_versions(f"name = 'karachi-home-{name}'"), key=lambda v: -int(v.version))


def write_history(name):
    """The versions for the page about the models, which can't read MLflow itself."""
    client = mlflow.MlflowClient()
    live = json.loads((LIVE / name / "card.json").read_text(encoding="utf-8"))["version"] if (LIVE / name).exists() else None
    if live is None:
        return
    rows = [{"version": int(v.version), "date": f"{datetime.fromtimestamp(v.creation_timestamp / 1000):%Y-%m-%d}", "score": client.get_run(v.run_id).data.metrics.get(SCORES[name]), "gate": v.tags.get("gate", ""), "live": int(v.version) == live} for v in versions(name)]
    (LIVE / name / "history.json").write_text(json.dumps(rows, ensure_ascii=False), encoding="utf-8")


def back(name):
    """Makes the version before the live one live again."""
    mlflow.set_tracking_uri(f"sqlite:///{(DATA / 'mlflow' / 'mlflow.db').as_posix()}")
    live = json.loads((LIVE / name / "card.json").read_text(encoding="utf-8"))["version"]
    before = next((v for v in versions(name) if int(v.version) < live and v.tags.get("gate") == "passed"), None)
    if not before:
        raise SystemExit(f"There is no version before {live}.")
    files = mlflow.artifacts.download_artifacts(f"runs:/{before.run_id}/model")
    shutil.copytree(files, LIVE / name, dirs_exist_ok=True)
    mlflow.MlflowClient().set_registered_model_alias(f"karachi-home-{name}", "champion", before.version)
    write_history(name)
    print(f"Version {before.version} is live again.")
