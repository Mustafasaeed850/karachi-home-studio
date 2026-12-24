"""One command for the models: gets what is new, trains, tests, and lets the new version go live only if it is good enough.

  python ml/run.py forecast    # about a minute, once a month when the new official prices are out
  python ml/run.py photo       # about 10 minutes
  python ml/run.py chat        # about 35 minutes
  python ml/run.py all
  python ml/run.py back chat   # makes the version before the live one live again
"""

import subprocess
import sys
from pathlib import Path

import ops

HERE = Path(__file__).parent
STEPS = {"forecast": ["forecast/update.py", "forecast/train.py"], "photo": ["photo/fetch.py", "photo/train.py"], "chat": ["chat/train.py"]}


def do(*command):
    print(">", *command, flush=True)
    return subprocess.run([sys.executable, *map(str, command)], cwd=HERE.parent).returncode == 0


def run(name):
    before = (ops.LIVE / name / "card.json").read_text(encoding="utf-8") if (ops.LIVE / name).exists() else None
    if not all(do(HERE / step) for step in STEPS[name]):
        return False
    if (ops.LIVE / name / "card.json").read_text(encoding="utf-8") == before:
        return True  # nothing better, so nothing changed
    tests = [HERE.parent / "api" / test for test in ("test_models.py", "test_chat.py")]
    if do("-m", "pytest", "-q", "-p", "no:cacheprovider", *tests, "-k", name):
        return True
    print("The service doesn't work with the new version.")
    ops.back(name)
    return False


if __name__ == "__main__":
    match sys.argv[1:]:
        case ["back", name] if name in STEPS:
            ops.back(name)
        case ["all"]:
            sys.exit(not all([run(name) for name in STEPS]))
        case [name] if name in STEPS:
            sys.exit(not run(name))
        case _:
            sys.exit(__doc__)
