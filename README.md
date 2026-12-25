# VELOCITY AI
Browser-only vehicle speed estimation. `npm install && npm run dev`; `npm run build` outputs a static `dist/`.

## Decisions
- Detector: YOLOX-Tiny ONNX (Apache-2.0; Ultralytics YOLO is AGPL-3.0). COCO ids: car 2, motorcycle 3, bus 5, truck 7.
- Inference: ONNX Runtime Web in a worker, WebGPU with WASM fallback.
- Tracking: ByteTrack-style two-stage matching in TypeScript (constant velocity instead of Kalman, greedy instead of Hungarian).
- Homography: proposed own 4-point solver instead of OpenCV.js (much smaller download).
- Timing: requestVideoFrameCallback `mediaTime`.

## Risks
- GitHub Pages can't set COOP/COEP headers, so WASM runs single-threaded there.
- WebGPU support and speed vary by device.
- Accuracy depends on calibration; unvalidated until tested against ground truth.

## Roadmap
1. Shell (done) 2. Video, camera, model loading (done) 3. Detection (done; input fixed at 416 px by the exported model) 4. Tracking (done) 5. Calibration (done)
6. Speed (done) 7. Violations (done) 8. Analytics, records (done) 9. Annotation, export (done) 10. Performance, tests, deploy (browser testing and accuracy validation outstanding)

## Calibration
Fixed camera only. Mark four road points in order, enter their positions in metres, then verify with
"Check a distance" on a measured length that was not used for calibration. Assumes a flat road and no lens distortion.

## Speed method
Bottom-centre of each box → homography → road metres, timed by `requestVideoFrameCallback` mediaTime.
Velocity is the Theil-Sen (median pairwise slope) fit over the last 1.5 s (up to 4 s at low frame rates); km/h = m/s × 3.6.
Needs 5 samples over 0.5 s inside the calibrated area. Quality is a heuristic from fit residuals, not a measured accuracy.

**Validation (not yet done):** time vehicles with known speeds, then report MAE = mean |estimate − truth| and mean percentage error.

## Violations
Confirmed only when a medium or high quality speed stays above limit + tolerance for 1 s.
"Approaching" is 90% of the limit or more, including unconfirmed readings above it.

## Video export
MediaRecorder captures the annotated canvas: MP4 (H.264) where supported, otherwise WebM. It is not a frame-exact
re-encode: only analyzed frames appear, duration follows wall-clock time (0.5× playback gives a clip twice as long),
and the clip is held in memory until downloaded. Zone and speeds appear only with speed estimation enabled.

## Deploy
- GitHub Pages: push to `main`, then set Settings → Pages → Source to "GitHub Actions". WASM is single-threaded there.
- Netlify: build `npm run build`, publish `dist`. `_headers` enables multi-threaded WASM.

## Test results
Unit tests cover detection decoding, tracking, homography, speed, violations, records and labels (`npm test`).
Real-footage accuracy (MAE, % error): **not measured**.

## Known limitations
Flat road and no lens distortion assumed; fixed camera; fixed 416 px model input; no webcam speed estimation;
occlusion can change IDs; OpenCV.js is not used (own homography solver). Model: YOLOX (Apache-2.0, Megvii).
