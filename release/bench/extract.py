"""Extract in a scratch directory containing 0.pq, 8.pq, t.pq. No image output."""

from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import hashlib, struct, subprocess, json
import numpy as np
import pyarrow.parquet as pq
import cv2

cv2.setNumThreads(1)
here = Path(__file__).resolve().parent
seen = set()


def patch(im, wide=False, fraction=2):
    h, w = im.shape[:2]
    side = min(1024 if wide else 192, min(h, w) // 8 * 8)
    x, y = (
        ((w - side) // 2, (h - side) // 2)
        if wide
        else ((w - side) * fraction // 32 * 8, (h - side) * fraction // 32 * 8)
    )
    a = im[y : y + side, x : x + side]
    if wide and side > 192:
        # Equal-area box filter, separable with exact integer overlap.
        idx = np.arange(1, 193) * side
        end, left = idx // 192, idx % 192
        for _ in range(2):
            prefix = np.cumsum(a, axis=0, dtype=np.int64)
            acc = (
                prefix[end - 1] * 192
                + a[np.minimum(end, side - 1)].astype(np.int64) * left[:, None, None]
            )
            a = np.diff(acc, axis=0, prepend=0).transpose(1, 0, 2)
        a = ((a + side * side // 2) // (side * side)).astype(np.uint8)
    rgba = cv2.cvtColor(a, cv2.COLOR_BGR2RGBA)
    return struct.pack("<I", rgba.size) + rgba.tobytes()


def load(name, n):
    counts = [0, 0]
    for batch in pq.ParquetFile(name + ".pq").iter_batches(
        32, columns=["image", "is_ai" if name == "t" else "label"]
    ):
        for row in batch.to_pylist():
            label = int(row["is_ai"]) if name == "t" else 1 - row["label"]
            if counts[label] >= n:
                continue
            raw = row["image"]["bytes"]
            key = hashlib.sha256(raw).digest()
            if key in seen:
                continue
            im = cv2.imdecode(np.frombuffer(raw, np.uint8), 1)
            if im is None or min(im.shape[:2]) < 96:
                continue
            seen.add(key)
            counts[label] += 1
            yield im, label
            if min(counts) >= n:
                return


def jpeg(im, quality):
    return cv2.imdecode(
        cv2.imencode(".jpg", im, [cv2.IMWRITE_JPEG_QUALITY, quality])[1], 1
    )


def variants(im, kind):
    if kind == "stress":
        h, w = im.shape[:2]
        side = min(h, w)
        x, y = (w - side) // 2, (h - side) // 2
        square = im[y : y + side, x : x + side]
        for target in (256, 512, 1024):
            interpolation = cv2.INTER_AREA if side > target else cv2.INTER_CUBIC
            yield jpeg(
                cv2.resize(square, (target, target), interpolation=interpolation), 85
            )
    else:
        yield im
        if kind == "normal":
            yield jpeg(im, 65)
            yield cv2.resize(im, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA)


def encode(data, kind, extra):
    frames = []
    for im, _ in data:
        for view in variants(im, kind):
            if extra:
                frames.extend((patch(view, fraction=1), patch(view, fraction=3)))
            else:
                frames.extend((patch(view), patch(view, True)))
    result = subprocess.run(
        ["node", here / "features.mjs"],
        input=b"".join(frames),
        stdout=subprocess.PIPE,
        check=True,
    )
    x = np.array([json.loads(v) for v in result.stdout.splitlines()])
    return x.reshape(len(data), -1, x.shape[-1] * 2), [y for _, y in data]


def process(samples, output, kind, extra=False):
    with ThreadPoolExecutor(max_workers=3) as pool:
        tasks = []
        batch = []
        for row in samples:
            batch.append(row)
            if len(batch) >= 20:
                tasks.append(pool.submit(encode, batch, kind, extra))
                batch = []
                if len(tasks) > 5:
                    tasks[-6].result()
        if batch:
            tasks.append(pool.submit(encode, batch, kind, extra))
        x, y = map(np.concatenate, zip(*(t.result() for t in tasks)))
        np.savez(output + ".npz", x=x, y=y)
        print(output, x.shape, y.sum(), flush=True)


if __name__ == "__main__":
    for name, n in [("0", 850), ("8", 500), ("t", 400), ("confirm", 200)]:
        shard = "8" if name == "confirm" else name
        mode = "normal" if name in ("0", "8") else "original"
        before = seen.copy()
        process(load(shard, n), "paired-" + name, mode)
        if name != "0":
            seen.clear()
            seen.update(before)
            process(load(shard, n), "side-" + name, mode, True)
    for name, n in [("0", 850), ("8", 160), ("t", 400)]:
        seen.clear()
        process(load(name, n), "challenge-" + name, "stress")
        if name != "0":
            seen.clear()
            process(load(name, n), "extras-" + name, "stress", True)
