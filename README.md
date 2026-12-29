# Project 13

**Fan safety, in your hands.**

A free, independent web app for Swifties. Check a suspicious link, a resale offer or a merch listing. Run a local model on a photo, a speech recording or five stills from a video. Each result explains what was checked and what still needs independent confirmation.

![Concert crowd, friendship bracelets and a ticket marked 13](dist/crowd.webp)

## Local development

All fonts, libraries and model files are included. No API keys or third-party inference service are needed. Use a current browser with WebAssembly SIMD and module workers.

Run this from the root of the repository with Python 3 installed.

```sh
python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Visit [localhost](http://127.0.0.1:8000/). For a static deployment, serve only `dist/` over HTTPS with JavaScript MIME types for .mjs and application/wasm for .wasm. Do not open the HTML directly from disk.

## Tests

Run `npm test` with Node.js 20 or later. The tests exercise URL parsing, offer rules, rejected files and checksums of the two models. No npm install is required.

For browser runtime checks use How it works, Run self-test. It checks three intentionally suspicious examples, speech-model execution on a generated test tone, and vision-model execution on PNG and five WebM frames of FFmpeg color patterns. These tests are not an accuracy benchmark. The web UI never retains personal history, only local category counts. Diagnostic tests and examples are excluded. Exported text may contain checked hostnames. Hosting logs are outside the app's control.

## Implementation notes

- checks.mjs has deterministic URL and English text rules. Weight sum >=3 produces the strongest warning. No live reputation, page fetch, inventory verification or ticket authentication.
- media.mjs decodes input using native browser codecs and samples RGB images normalized to [-1,1] and mono 16 kHz speech. Model inference runs in worker.mjs on ONNX Runtime Web 1.22.0 WASM. Worker terminates after a scan or cancellation. Binary model files must not be altered by hosting middleware. First use needs about 100 MB for vision or 13 MB for audio, including the shared runtime. Diagnostics may re-fetch files if caching is disabled.
- Vision is prithivMLmods/Deepfake-Detection-Exp-02-22-ONNX, model_quantized.onnx. The six visionNN.bin files in order form a single model, SHA256 5a28be5f56b576f524a8ae3a67e4909b237bdb82b60a71a03d30279e9d283888.
- Audio is NAVER AASIST from https://github.com/clovaai/aasist, standard AASIST.conf and AASIST.pth converted with torch 2.6.0 CPU eval, opset 17, logits only, wave shape [1,64600], SHA256 4b7e5d866fe38d9fe7c4be22d459807e0fb654c5f3d5d37cf9eab1d4b6ef36d6. Matched PyTorch on a generated noise vector within 0.001 tolerance. Class zero indicates spoof or deepfake for both models. See dist/licenses.txt.
- Before promoting reliability, evaluate on a consented, labeled holdout including compressed portraits, synthetic and real speech, clips, varied languages and devices. Report false alerts, missed detections and abstentions by domain and modality. A single frame crossing 0.80 triggers review. This may amplify false alerts. Do not label scores as factual probabilities or use them for automatic enforcement.

## Scope

This project is unaffiliated with Taylor Swift and Taylor Nation. A warning is a reason to investigate. A low score is never a guarantee. See [model and dependency notices](dist/licenses.txt) for attribution and licensing.
