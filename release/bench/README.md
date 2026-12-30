# Image detection evaluation

[Measured results](../public/radar/metrics.json) · [Compare the models](https://swiftie-check.pages.dev/radar/#benchmark)

This is an offline whole-image experiment. A score of 80 out of 100 triggers review. The scores are uncalibrated. A missed detection does not show that an image is genuine. A positive result cannot establish who made an image or whether a post is deceptive.

| Frequency classifier | AI detected | Real images flagged | Recall | Precision | False positive rate | ROC AUC |
| --- | ---: | ---: | ---: | ---: | ---: | ---: |
| Original | 186/500 | 31/500 | 37.2% | 85.7% | 6.2% | 0.856 |
| JPEG quality 65 | 193/500 | 36/500 | 38.6% | 84.3% | 7.2% | 0.854 |
| Half size | 135/500 | 10/500 | 27.0% | 93.1% | 2.0% | 0.886 |
| External set | 37/123 | 11/122 | 30.1% | 77.1% | 9.0% | 0.741 |

At this cutoff the existing portrait ViT and the experimental equal-weight average both produced zero alerts on all four runs. With no predicted positives, precision is undefined (stored as zero in JSON and displayed as a dash). The release drops the average. It displays both scores and requests review when either model reaches 80. Model disagreement above 45 points gets its own warning. The benchmark informed this design, so the release decision was not blind to the results.

## Reproduce

Use a separate working directory. Obtain the following Parquet shards from the dataset publishers under their terms. Do not check the samples into Git.

- [theminji/ai-vs-real-20k](https://huggingface.co/datasets/theminji/ai-vs-real-20k/tree/7f15e6b97b5508fad51813c27893e4987cb71ef8/data) — save train-00000-of-00009.parquet as 0.pq and train-00008-of-00009.parquet as 8.pq. Label 0 is AI.
- [tellif/ai_vs_real_image_semantically_similar_eval](https://huggingface.co/datasets/tellif/ai_vs_real_image_semantically_similar_eval/tree/9d3e9aa2fb5a74820bf00efb6497c401f071d5bf/data) — save test-00000-of-00001.parquet as t.pq. The positive label is is_ai.

From that directory, set REPO to the absolute path of this checkout. Use Python 3.12 in a virtual environment.

```sh
cat "$REPO"/dist/engine/vision0?.bin >vit.onnx
python -m pip install numpy scipy opencv-python-headless pyarrow onnxruntime scikit-learn
python "$REPO/release/bench/evaluate.py"
```

The script writes spectrum.json and metrics.json. The browser weights use the former as the default export in weights.mjs. Hashes remove byte-identical images across splits. The script skips undecodable images and sides below 96 pixels. It fits standardized logistic regression on the first 850 images per class of shard 0, with three views each. Each view uses 63 log-transformed mean absolute AC coefficients from 8 × 8 grayscale blocks. It evaluates 500 per class from shard 8 and all eligible examples from the external set. JPEG and half-size rows reuse the same images, so do not add those denominators together. Counts in JSON are TN, FP, FN, TP. Below-cutoff readings count as negatives.

The browser and OpenCV use different resampling implementations. The test excludes face crops, metadata, audio and video. It does not measure fan submissions, identity swaps specifically, or the effect of picking a maximum over multiple crops. Near-duplicates, unknown pretraining overlap and compression differences may bias results. Precision changes with prevalence. Verify the original source independently.
