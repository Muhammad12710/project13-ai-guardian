# Development and deployment

[Project overview](../README.md) · [Methodology](METHODS.md) · [Privacy](PRIVACY.md)

## Run from a clean checkout

You need access to the repository, Git and Python 3. The web application itself is static HTML, CSS and JavaScript. Python serves files locally. It never performs model inference.

```sh
git clone https://github.com/Muhammad12710/project13-ai-guardian.git
cd project13-ai-guardian
python -m http.server 8000 --bind 127.0.0.1 --directory dist
```

Open [the local app](http://127.0.0.1:8000/). On Windows, `py -3` can replace `python`. On macOS and Linux, try `python3`. Serving from the loopback interface keeps this development server local to your machine.

Use a modern browser with WebAssembly SIMD, module workers, Canvas and Web Audio. Video compatibility depends on the platform decoder. All model and runtime files are bundled. Once cloned, the scanner can run from the local server without a connection to an inference API.

## Verify the build

Run the following with Node.js 20 or newer. There are no dependencies to install.

```sh
npm test
```

- [Rule tests](../tests/rules.mjs) exercise URL handling, example offers, alerts and invalid files.
- [Model integrity tests](../tests/models.mjs) verify both model digests. The vision hash covers the concatenated files in numerical order.

In the page footer, choose **How it works → Run self-test**. Expect one result per mode. The three rule examples should trigger high-risk warnings. Audio uses a generated test tone. Image and video checks use small color patterns in `dist/engine/`. These fixtures exercise the code paths, not classification accuracy.

## Model files

| Artifact | Source and handling |
| --- | --- |
| `vision00.bin` through `vision05.bin` | [Quantized vision model](https://huggingface.co/prithivMLmods/Deepfake-Detection-Exp-02-22-ONNX/tree/2f434e94b7851d22589aa49d1f6b0c12b455304c/onnx), split into consecutive chunks of up to 15,000,000 bytes. The assembled file contains 88,663,348 bytes. |
| `voice.bin` | [NAVER AASIST](https://github.com/clovaai/aasist) standard weights converted to a fixed-shape ONNX graph with PyTorch 2.6.0 CPU in evaluation mode. The file contains 1,471,440 bytes. |
| `ort*.mjs` and `ort*.wasm` | Browser runtime from ONNX Runtime Web 1.22.0. Keep the matching JavaScript and WebAssembly files together. |

The worker checks the byte count at load time. The separate test suite checks SHA-256 hashes. If you change model versions, independently verify the upstream license, label order, expected tensor shapes, normalization and intended domain. Update the worker's size constants, tests, documentation and third-party notices together. Reassess thresholds using a labeled evaluation set.

## Deploying the app

1. Run the tests, then publish only the contents of `dist/` to a static HTTPS host. The repository root includes development material that does not need to be served.
2. Serve `.mjs` as JavaScript and `.wasm` as `application/wasm`. Serve `.bin` files as binary content. An HTML fallback returned for a missing model breaks inference.
3. Keep relative URLs intact, including `engine/`, icons and fonts. Do not rewrite model downloads or alter the binary bytes. Check host limits for files up to 15 MB.
4. Respect the page's Content Security Policy. The scanner needs same-origin asset requests, WebAssembly execution, module workers and local blob URLs for media.
5. Deploy changed models and runtime files together. Invalidate stale cached files when reusing a URL.
6. Run the in-browser self-test on the deployed origin and check the mobile layout. A successful home page load alone only verifies the shell.

## Troubleshooting

| Symptom | First checks |
| --- | --- |
| Blank controls under the headline | Serve the app over HTTP or HTTPS. Check module paths and JavaScript MIME types. |
| A media scan stops while loading | Look for a missing shard, a failed WASM request or a browser memory limit. Close other heavy tabs and retry. |
| A valid movie will not open | Try a shorter clip exported to a browser-supported MP4 or WebM codec. |
| A speech recording is rejected | Use at least 4.1 seconds of audible speech without long silences. |
| Stats disappear after a reload | Check whether the browser blocks or clears local storage. |
| A result looks wrong | Review individual reasons, sample times and the [known limitations](METHODS.md). Preserve a synthetic reproduction case for testing. |
