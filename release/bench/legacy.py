"""Preprocessing for the original image benchmark and the frozen baseline."""

import cv2, numpy as np
from scipy.fft import dctn


def transform(img, mode):
    if mode == "small":
        img = cv2.resize(img, None, fx=0.5, fy=0.5, interpolation=cv2.INTER_AREA)
    if mode == "jpeg":
        img = cv2.imdecode(
            cv2.imencode(".jpg", img, [cv2.IMWRITE_JPEG_QUALITY, 65])[1], 1
        )
    h, w = img.shape[:2]
    s = 224 / max(h, w)
    w, h = max(1, round(w * s)), max(1, round(h * s))
    x, y = (224 - w) // 2, (224 - h) // 2
    out = np.full((224, 224, 3), 255, np.uint8)
    out[y : y + h, x : x + w] = cv2.resize(img, (w, h), interpolation=cv2.INTER_AREA)
    return out[:, :, ::-1].copy()


def features(img):
    gray = img @ np.array([0.299, 0.587, 0.114])
    blocks = gray.reshape(28, 8, 28, 8).transpose(0, 2, 1, 3)
    spectral = np.abs(dctn(blocks, axes=(2, 3), norm="ortho")).mean(axis=(0, 1))
    return np.log1p(spectral.flatten()[1:])
