"""Optional cross-check using original files decoded by local Chromium. No requests leave the browser."""

from pathlib import Path
from base64 import b64encode
import os, json, hashlib
import pyarrow.parquet as pq
from playwright.sync_api import sync_playwright

dist = Path(__file__).resolve().parents[1] / "dist"
seen = set()


def samples(name, n):
    counts = [0, 0]
    for batch in pq.ParquetFile(name + ".pq").iter_batches(
        32, columns=["image", "is_ai" if name == "t" else "label"]
    ):
        for row in batch.to_pylist():
            y = int(row["is_ai"]) if name == "t" else 1 - row["label"]
            if counts[y] >= n:
                continue
            raw = row["image"]["bytes"]
            key = hashlib.sha256(raw).digest()
            if key in seen:
                continue
            seen.add(key)
            counts[y] += 1
            yield raw, y
            if min(counts) >= n:
                return


def serve(route):
    name = route.request.url.removeprefix("https://benchmark.invalid/")
    if name == "":
        return route.fulfill(
            body="<title>Local comparison</title>", content_type="text/html"
        )
    if name in (
        "photo.mjs",
        "texture.mjs",
        "trees.mjs",
        "texture-model.mjs",
        "forensics.mjs",
        "weights.mjs",
    ):
        return route.fulfill(path=dist / name, content_type="text/javascript")
    if name == "frame.mjs":
        media = (dist / "media.mjs").read_text()
        return route.fulfill(
            body=media[media.index("function checkSize") : media.index("const heard")]
            + "export {frame}",
            content_type="text/javascript",
        )
    route.abort()


score = """async values=>{
 const {imageScore}=await import('./photo.mjs')
 const {spectral}=await import('./forensics.mjs')
 const {frame}=await import('./frame.mjs')
 const out=[]
 for(const raw of values){
  const img=await createImageBitmap(new Blob([Uint8Array.from(atob(raw),c=>c.charCodeAt(0))]))
  try{out.push([spectral(frame(img,img.width,img.height)),imageScore(img)])}finally{img.close()}
 }
 return out
}"""


def run(batch, counts):
    values = page.evaluate(score, [b64encode(raw).decode() for raw, _ in batch])
    for (_, y), v in zip(batch, values, strict=True):
        for i, threshold in enumerate((0.80, 0.90)):
            counts[i][2 * y + int(v[i] >= threshold)] += 1


with sync_playwright() as pw:
    browser = pw.chromium.launch(
        executable_path=os.getenv("CHROMIUM"), args=["--no-proxy-server"]
    )
    print(browser.version, flush=True)
    page = browser.new_page(service_workers="block")
    page.route("**/*", serve)
    page.goto("https://benchmark.invalid/")
    for _ in samples("0", 850):
        pass
    for name, n in [("8", 500), ("t", 400), ("8", 200)]:
        batch = []
        counts = [[0] * 4 for i in range(2)]
        for row in samples(name, n):
            batch.append(row)
            if len(batch) == 6:
                run(batch, counts)
                batch.clear()
        if batch:
            run(batch, counts)
        print(name, n, json.dumps(counts), flush=True)
    browser.close()
