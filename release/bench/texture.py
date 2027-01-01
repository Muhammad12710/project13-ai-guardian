"""Fit only on shard 0. Export and verify the browser model on each evaluation split."""

from pathlib import Path
import json, subprocess
from scipy.special import expit
from extract import load
from legacy import transform, features
import numpy as np
from sklearn.ensemble import HistGradientBoostingClassifier
from sklearn.metrics import confusion_matrix, roc_auc_score
from sklearn.model_selection import train_test_split

here = Path(__file__).resolve().parent


def report(y, s, cutoff=0.90):
    tn, fp, fn, tp = map(int, confusion_matrix(y, s >= cutoff).ravel())
    return {
        **{
            k: round(float(v), 4)
            for k, v in {
                "accuracy": (tp + tn) / len(y),
                "precision": tp / max(1, tp + fp),
                "recall": tp / (tp + fn),
                "f1": 2 * tp / (2 * tp + fp + fn),
                "roc_auc": roc_auc_score(y, s),
                "fpr": fp / (fp + tn),
            }.items()
        },
        "counts": [tn, fp, fn, tp],
    }


train = np.load("paired-0.npz")
x, y = train["x"], train["y"]
aug = np.load("challenge-0.npz")
np.testing.assert_array_equal(aug["y"], y)
x = np.concatenate([x, aug["x"]], axis=1)
fit, val = train_test_split(
    np.arange(len(y)), test_size=0.2, stratify=y, random_state=13
)
model = HistGradientBoostingClassifier(
    random_state=13,
    max_iter=160,
    max_leaf_nodes=12,
    l2_regularization=2,
    learning_rate=0.085,
    early_stopping=False,
)
model.fit(np.concatenate(x[fit]), y[fit].repeat(x.shape[1]))
print("Validation", report(y[val], model.predict_proba(x[val, 0])[:, 1]))
for i in range(3, 6):
    print("Validation crop", i, report(y[val], model.predict_proba(x[val, i])[:, 1]))


def export(nodes):
    return [
        (
            float(n["value"])
            if n["is_leaf"]
            else [
                int(n["feature_idx"]),
                float(n["num_threshold"]),
                int(n["left"]),
                int(n["right"]),
            ]
        )
        for n in nodes
    ]


weights = {
    "threshold": 0.90,
    "base": float(model._baseline_prediction[0, 0]),
    "trees": [export(t[0].nodes) for t in model._predictors],
}
Path("texture-model.mjs").write_text(
    "export default " + json.dumps(weights, separators=(",", ":")) + "\n"
)
public = here.parent / "public"
baseline = json.loads((public / "radar/metrics.json").read_text())
metrics = {}
code = """import model from './texture-model.mjs'
import {scoreRegions} from '%s'
import {createInterface} from 'node:readline'
for await(const row of createInterface({input:process.stdin})) {
 const [center,a,b]=JSON.parse(row)
 const wide=center.slice(276)
 console.log(scoreRegions([center,a.concat(wide),b.concat(wide)],model))
}
""" % (public / "trees.mjs").as_uri()


def evaluate(main, extra, modes):
    data = np.load(main + ".npz")
    side = np.load(extra + ".npz")
    np.testing.assert_array_equal(data["y"], side["y"])
    y = data["y"]
    for i, mode in enumerate(modes):
        x = data["x"][:, i]
        a, b = np.split(side["x"][:, i], 2, axis=1)
        regions = [
            x,
            np.column_stack([a, x[:, 276:]]),
            np.column_stack([b, x[:, 276:]]),
        ]
        predicted = expit(
            np.mean([model.decision_function(r) for r in regions], axis=0)
        )
        payload = "".join(
            json.dumps([v.tolist() for v in row]) + "\n" for row in zip(x, a, b)
        )
        js = subprocess.run(
            ["node", "--input-type=module", "-e", code],
            input=payload,
            capture_output=True,
            check=True,
            text=True,
        )
        scores = np.array([float(t) for t in js.stdout.splitlines()])
        np.testing.assert_allclose(scores, predicted, rtol=1e-10, atol=1e-10)
        row = metrics[mode] = {"total": len(y), "ai": int(y.sum())}
        if mode in ("base", "jpeg", "small", "external"):
            old = baseline[mode]
            assert len(y) == old["total"] and y.sum() == old["ai"]
            row.update({k: old[k] for k in ("vision", "spectrum", "blend")})
        row["texture"] = report(y, scores)
        print(mode, row["texture"], flush=True)


evaluate("paired-8", "side-8", ["base", "jpeg", "small"])
evaluate("paired-t", "side-t", ["external"])
evaluate("paired-confirm", "side-confirm", ["confirm"])
for key in ["t", "8"]:
    evaluate(
        "challenge-" + key, "extras-" + key, [key + str(w) for w in [256, 512, 1024]]
    )

# Evaluate the retired frequency weights on another, previously unused group of 400.
for name, n in [("0", 850), ("8", 500), ("t", 400)]:
    for _ in load(name, n):
        pass
old = json.loads(
    (public / "weights.mjs").read_text().split("export default ")[1].strip().rstrip(";")
)
rows = [
    (y, expit(features(transform(im, "base")) @ np.array(old["weight"]) + old["bias"]))
    for im, y in load("8", 200)
]
y, s = np.array(rows).T
np.testing.assert_array_equal(y, np.load("paired-confirm.npz")["y"])
metrics["confirm"]["spectrum"] = report(y, s, 0.80)
print("Previous frequency model on confirmation set", metrics["confirm"]["spectrum"])
Path("comparison.json").write_text(json.dumps(metrics, indent=2) + "\n")
