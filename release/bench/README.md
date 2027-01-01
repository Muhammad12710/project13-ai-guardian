# Photo detection evaluation

[Measured results](../public/radar/metrics.json) · [Interactive comparison](https://swiftie-check.pages.dev/radar/#benchmark)

A photo now prompts review at a texture score of 90 out of 100. A score of 90 does **not** mean a 90% chance that a photo is generated. At 20 or below the scanner reports a weak signal. Other below-threshold scores are inconclusive. The model looks for image-generation patterns. It cannot identify a person, prove an edit, or determine whether a post is deceptive.

## Results on original files

The following comparisons use the same files, with each model's own review threshold. We counted a score below the threshold as no alert. All numbers exclude face crops and metadata. The comparison is between the primary image classifiers, which is narrower than evaluating the full user experience.

| Offline set | Previous frequency model at 80, AI caught | Previous real photos flagged | Current texture model at 90, AI caught | Current real photos flagged | Current accuracy |
| --- | ---: | ---: | ---: | ---: | ---: |
| Main | 186/500 | 31/500 | 327/500 | 5/500 | 82.2% |
| Separate dataset | 37/123 | 11/122 | 57/123 | 8/122 | 69.8% |
| Additional files from the main source | 84/200 | 16/200 | 131/200 | 2/200 | 82.25% |

The portrait ViT and the former equal-weight average generated no alerts at 80 in the original four offline tests. Precision is undefined with no predicted positives. Radar displays a dash. ViT is still used for sampled video frames. We have no video accuracy estimate.

**Browser cross-check.** We ran 1,645 original files through the built JavaScript in Chromium 158.0.8127.0. The new model produced the same aggregate counts shown above for each set. With browser resizing the previous frequency model caught 136/500, 28/123 and 56/200 generated images and flagged 24/500, 10/122 and 16/200 real photos respectively. The older method resizes the whole picture to fit a 224-pixel box. Canvas and OpenCV resizing can differ.

## Recompression and cropping

| View | Generated images caught | Real photos flagged |
| --- | ---: | ---: |
| Main, JPEG quality 65 | 357/500 | 8/500 |
| Main, half resolution | 343/500 | 4/500 |
| Main subset, square JPEG 256 px | 44/160 | 1/160 |
| Main subset, square JPEG 512 px | 71/160 | 2/160 |
| Main subset, square JPEG 1,024 px | 100/160 | 3/160 |
| Separate set, square JPEG 256 px | 15/123 | 6/122 |
| Separate set, square JPEG 512 px | 33/123 | 5/122 |
| Separate set, square JPEG 1,024 px | 57/123 | 7/122 |

Square crops are centered, resized to the specified width, encoded as JPEG at quality 85 and decoded. The main subset uses the first 160 eligible images of each class. These stress tests reuse files. Adding the row totals would double-count photos. Small, cropped social posts are a particular weakness. At 256 pixels on the separate set the model missed 108 of 123 generated images.

## How it works

The browser computes color and luminance residuals, local correlations, block boundaries and frequency statistics from native pixels. It pairs each of three 8-pixel-aligned regions up to 192 pixels wide with the same wider center view, up to 1,024 pixels wide. The wider patch uses integer area averaging. Each pair produces 552 features. A 160-tree gradient boosting model scores the pairs. The browser averages their raw decision values and applies a sigmoid once. These regions can overlap, especially in small files. The optional YuNet face reading does not change the texture alert. An embedded AI declaration is highlighted separately without claiming signer trust.

Training uses 850 originals per class from shard 0, split by original into 1,360 for fitting and 340 for validation, seed 13. The six training views per original are the original, JPEG 65, half size, and three square JPEG crops. The fit uses the native center patch and the wider field. Model development included comparisons of patch pooling and review cutoffs. We picked 90 to reduce false alarms, accepting more missed generations. The original and separate evaluation results informed development, including the crop stress tests. We evaluated another 200 files per class from shard 8 after fixing the model and cutoff.

No file names, EXIF fields or dimensions are inputs. Camera processing, resolution, subject matter and compression may still act as shortcuts. Byte-identical files are excluded across primary splits. Near-duplicates and dataset artifacts may remain. Precision depends on prevalence. No set measures Taylor Swift posts specifically. For a real decision, check the source and original file.

## Reproduce

Use a scratch directory outside the repository. Obtain these Parquet shards under their publishers' terms. Keep images and feature arrays outside Git.

- [theminji/ai-vs-real-20k](https://huggingface.co/datasets/theminji/ai-vs-real-20k/tree/7f15e6b97b5508fad51813c27893e4987cb71ef8/data) — save train-00000-of-00009.parquet as 0.pq and train-00008-of-00009.parquet as 8.pq. Label 0 is AI.
- [tellif/ai_vs_real_image_semantically_similar_eval](https://huggingface.co/datasets/tellif/ai_vs_real_image_semantically_similar_eval/tree/9d3e9aa2fb5a74820bf00efb6497c401f071d5bf/data) — save test-00000-of-00001.parquet as t.pq. The positive label is is_ai.

Set REPO to the absolute checkout path. Use Node 24 and a Python 3.12 virtual environment. The export uses the tree structure in scikit-learn 1.8.0. The following commands write to the scratch directory.

```sh
python -m pip install numpy==2.3.5 scipy==1.17.0 opencv-python-headless==5.1.0.95 pyarrow==25.0.1 scikit-learn==1.8.0
python "$REPO/release/bench/extract.py"
OPENBLAS_NUM_THREADS=1 OMP_NUM_THREADS=3 python "$REPO/release/bench/texture.py"
```

extract.py streams raw patches through the same JavaScript feature code as the scanner. texture.py writes texture-model.mjs and comparison.json and checks all exported predictions against scikit-learn. It preserves the previous model metrics for the four existing test views and computes the old frequency baseline on the additional group. Counts in the JSON are true negatives, false positives, false negatives and true positives, in that order. The reader skips undecodable files and originals with a side below 96 pixels.

To repeat the browser comparison, build the release and provide a local Chrome or Chromium binary using the CHROMIUM environment variable. The test intercepts requests locally and prints only the version and counts. The six lists in the output alternate between the frequency and texture models.

```sh
npm --prefix "$REPO/release" run build
python -m pip install playwright
python "$REPO/release/bench/browser.py"
```

Optional legacy benchmark, including ViT and the retired equal-weight average.

```sh
cat "$REPO"/dist/engine/vision0?.bin >vit.onnx
python -m pip install onnxruntime
python "$REPO/release/bench/evaluate.py"
```
