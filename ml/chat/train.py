"""Trains the chat model, tests it, and lets it go live if it is at least as good as the live one.

  python ml/chat/train.py                # about 35 minutes on a laptop
  python ml/chat/train.py --steps 1500   # a quick try
"""

import argparse
import math
import os
import sys
import tempfile
import time
from pathlib import Path

sys.path[:0] = [str(Path(__file__).parents[1]), str(Path(__file__).parents[2] / "api")]
import data  # noqa: E402
import reader  # noqa: E402
from check import check, examples  # noqa: E402
from understand import WORDS, Understander, np  # noqa: E402

TESTS = ("test", "outside")  # messages written for this project, and messages that another language model wrote
LEAST = 0.75  # a model that understands fewer test messages never goes live


def learning_rate(step, steps, most):
    warm = min(500, steps // 10)
    return most * (step + 1) / warm if step < warm else most * (0.02 + 0.98 * 0.5 * (1 + math.cos(math.pi * (step - warm) / (steps - warm))))


def tested(understander):
    """How it does on all test messages: the share it understands, also within the answers it offers, and how sure it is."""
    shares, rows = {}, []
    for name in TESTS:
        shares[name], more = check(understander, name)
        rows += more
    return {"right": sum(r[0] for r in rows) / len(rows), "offered": sum(r[4] for r in rows) / len(rows), "sure": sum(r[1] for r in rows) / len(rows), **shares}, rows


def main():
    import ops  # here, because the programs that make the messages load this file too and don't need these
    import torch
    from model import ChatModel, export

    sys.stdout.reconfigure(encoding="utf-8")
    options = argparse.ArgumentParser()
    options.add_argument("--steps", type=int, default=7000)
    options.add_argument("--messages", type=int, default=1_000_000)
    options.add_argument("--size", type=int, default=160)
    options.add_argument("--seed", type=int, default=1)
    args = options.parse_args()
    began = time.time()

    held = {" ".join(reader.read(text)[0]) for name in ("dev", *TESTS) for text, _ in examples(name)}
    made = data.make(args.messages, args.seed, held)
    seen = np.bincount([w for _, requests in made for w in requests], minlength=len(WORDS))
    rare = [WORDS[i] for i in range(2, len(WORDS)) if seen[i] < len(made) / 10_000 and not WORDS[i].startswith("n:")]
    assert not rare, f"The training messages hardly mention {rare}"
    corrected = data.corrected()
    messages = data.Messages(made + corrected)
    print(f"{len(made):,} messages and {len(corrected)} from your corrections, {len(messages.known):,} known words ({time.time() - began:.0f} s)", flush=True)

    torch.manual_seed(args.seed)
    torch.set_num_threads(max(1, os.cpu_count() - 4))  # leaves some for you
    model = ChatModel(len(messages.known), args.size)
    size = sum(p.numel() for p in model.parameters())
    optimizer = torch.optim.AdamW(model.parameters(), betas=(0.9, 0.98), weight_decay=0.01)
    ops.start("chat", f"size {args.size}, {args.steps} steps", {**vars(args), "parameters": size, "known_words": len(messages.known)})

    rnd, step, total = np.random.default_rng(args.seed), 0, 0.0
    while step < args.steps:
        for words, letters, at, said in messages.batches(256, rnd):
            for group in optimizer.param_groups:
                group["lr"] = learning_rate(step, args.steps, 1.5e-3)
            words, letters, at, said = map(torch.from_numpy, (words, letters, at, said))
            scores = model(words, letters, at, said[:, :-1])
            loss = torch.nn.functional.cross_entropy(scores.flatten(0, 1), said[:, 1:].flatten(), ignore_index=0, label_smoothing=0.02)
            optimizer.zero_grad()
            loss.backward()
            torch.nn.utils.clip_grad_norm_(model.parameters(), 1.0)
            optimizer.step()
            step, total = step + 1, total + loss.item()
            if step % 250 == 0:
                ops.mlflow.log_metric("loss", total / 250, step)
                print(f"step {step}: loss {total / 250:.3f} ({time.time() - began:.0f} s)", flush=True)
                total = 0.0
            if step == args.steps:
                break

    with tempfile.TemporaryDirectory() as folder:
        files = Path(folder)
        export(model, files)
        (files / "card.json").write_text('{"version": 0, "words": ' + str([*messages.known]).replace("'", '"') + "}", encoding="utf-8")
        new = Understander(files)
        dev, dev_rows = check(new, "dev")
        parts, rows = tested(new)
        scores = {"dev": dev, **parts, "minutes": (time.time() - began) / 60}
        test, old = parts["right"], tested(Understander())[0]["right"] if (ops.LIVE / "chat" / "card.json").exists() else 0
        ops.mlflow.log_metrics({**scores, "live_test": old})
        print({k: round(v, 3) for k, v in scores.items()}, f"live model: {old:.3f}")
        for right, sure, text, got, offered in dev_rows:
            if not right:
                print(f"  dev  {text}  →  {got}  ({sure:.2f}{', offered' if offered else ''})")
        problems = [f"it understands {test:.0%} of the test messages, the live one {old:.0%}"] if test < old else [f"it understands only {test:.0%} of the test messages"] if test < LEAST else []
        sizes = sum(f.stat().st_size for f in files.glob("*.onnx"))
        del new
        ops.release("chat", files, {**{name: round(share, 4) for name, share in parts.items()}, "test_messages": len(rows), "training_messages": len(made), "corrections": len(corrected), "parameters": size, "bytes": sizes, "words": [*messages.known]}, problems)


if __name__ == "__main__":
    main()
