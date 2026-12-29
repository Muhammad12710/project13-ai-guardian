# How the scanner reaches a result

[Project overview](../README.md) · [Tests](DEVELOPMENT.md) · [Privacy](PRIVACY.md)

## The question each check answers

A seller can attach an authentic video to a dishonest offer. A legitimate fan can post a heavily edited photograph. Project 13 keeps the sales message and the media separate so that one score never vouches for the other.

```mermaid
flowchart TD
  A[Choose a check] --> B[Link or offer]
  A --> C[Media file]
  B --> D[Parse addresses and match rules]
  D --> E[Explain triggered rules]
  C --> F[Decode and sample locally]
  F --> G[Run vision or speech model]
  G --> H[Show scores and limits]
  E --> I[Review next steps]
  H --> I
```

## Links and listings

[checks.mjs](../dist/checks.mjs) accepts HTTP and HTTPS. A bare domain defaults to HTTPS for parsing. The app reads the hostname with the browser URL parser. It makes no network request to that hostname. The offer modes collect the optional address and explicit HTTP(S) links from the message. The limit is five distinct address strings. Without an address, the message must contain at least ten characters after trimming.

The reference list contains a few artist, store and ticketing hostnames. A match supplies context only. A missing match alone adds no risk points. The app cannot resolve a shortened URL or inspect a seller's account.

| Weight | Examples of matching evidence |
| --- | --- |
| 1 | An unencrypted link, a shortener, a deadline, a large discount or another URL in a query parameter |
| 2 | A numeric host, selected brand lookalikes, advance payment or screenshot-only delivery |
| 3 | Embedded credentials, a gift card request or a request for a login code |

The rule engine sums the weights. A score of 0 produces **No obvious warning signs**, 1–2 produces **Worth a closer look**, and 3 or more produces **High-risk signs**. Each text rule can fire once per message. Address rules are evaluated per distinct address. The UI removes duplicate explanations after scoring.

### Worked example

> Two tickets left. Send a gift card in the next 10 minutes. Screenshots only.

The gift card adds 3 points, the deadline adds 1, and screenshots add 2. The total of 6 produces a high-risk warning. This is a reason to pause and check the transfer process independently. A sentence like “I never accept gift cards” can also trigger the rule because the matcher does not understand negation. Message matching is designed for English.

## Media inputs

| Input | Accepted formats | Limits | Samples |
| --- | --- | --- | --- |
| Image | JPEG, PNG, WebP | 15 MiB | One whole image |
| Audio | WAV, MP3, M4A, OGG, WebM | 15 MiB, about 4.04–180 seconds | Up to three windows |
| Video | MP4, WebM, MOV | 80 MiB, 0.5–600 seconds | Frames at 10%, 30%, 50%, 70% and 90% |

The browser must support the file's MIME type and codec. A valid file extension alone is insufficient. Images and video frames must be at least 96 pixels in each dimension and no larger than 45 million pixels.

### Image and video

The browser draws each frame onto a white 224 × 224 canvas, converts the RGB channels to values in the range −1 to 1, and sends a float tensor of shape `[1, 3, 224, 224]` to the worker. It resizes the entire image. It does not detect or crop faces. Small faces, extreme aspect ratios, artwork, screenshots and heavy compression may produce misleading results.

The vision model is [prithivMLmods/Deepfake-Detection-Exp-02-22-ONNX](https://huggingface.co/prithivMLmods/Deepfake-Detection-Exp-02-22-ONNX). The quantized file is split into six parts for delivery. The worker reassembles them in numerical order before starting inference.

A 20-second clip yields frames near 2, 6, 10, 14 and 18 seconds. A short edit at 8 seconds could be missed completely. Video analysis does not inspect motion, lip sync or audio. A separate audio check is necessary to examine a speech recording.

### Speech

[Media preparation](../dist/media.mjs) decodes the recording at 16 kHz and averages channels to mono. One 64,600-sample window spans 4.0375 seconds. The app centers a single window, places two at the ends or adds a third in the middle. It skips near-silent windows. If every sampled window is too quiet, the scan ends without a verdict.

The speech model is [NAVER AASIST](https://github.com/clovaai/aasist), converted from the standard AASIST checkpoint to ONNX opset 17 with a fixed input of `[1, 64600]` and logits output. It detects patterns associated with spoofed speech. It cannot match a speaker to Taylor Swift, determine consent or name the software that produced a clip. Singing, music, crowd noise and recordings played through another device can interfere.

## Interpreting a score

[worker.mjs](../dist/worker.mjs) uses ONNX Runtime Web 1.22.0 with one WebAssembly thread. Each model returns two logits. The app computes the softmax value for class zero, the synthetic or spoof class. The highest sampled score determines the label.

| Highest score | Label | Reading |
| --- | --- | --- |
| 0 to 0.20 | No strong synthetic signal | No sampled segment crossed the review threshold. Edits can still be present. |
| Above 0.20 and below 0.80 | Inconclusive signal | Seek another source before drawing conclusions. |
| 0.80 to 1 | Possible synthetic media | At least one sample deserves closer inspection. A false alert remains possible. |

The UI rounds displayed scores to three decimal places after comparison. The thresholds are experimental. The highest-score rule gives a single unusual frame enough weight to trigger a review. It can increase false alerts as more frames are sampled. Scores from different models should never be averaged into a fraud probability.

## What has been tested

The included checks verify the rules, model file hashes, sample counts and ability to run inference. They do not measure detection quality on real posts. For a reliability study, use a separate consented and labeled set of media, keep related originals and edits in the same split, and report false positives, missed manipulations, inconclusive results and decode failures separately. Break results down by content type, compression and recording conditions. Publish sample counts alongside any percentages.
