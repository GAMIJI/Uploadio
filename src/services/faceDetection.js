import { FilesetResolver, FaceDetector } from '@mediapipe/tasks-vision';

let detectorPromise = null;

const getFaceDetector = async () => {
  if (detectorPromise) return detectorPromise;

  detectorPromise = (async () => {
    const vision = await FilesetResolver.forVisionTasks(
      'https://cdn.jsdelivr.net/npm/@mediapipe/tasks-vision@0.10.35/wasm'
    );
    return FaceDetector.createFromOptions(vision, {
      baseOptions: {
        modelAssetPath:
          'https://storage.googleapis.com/mediapipe-models/face_detector/blaze_face_short_range/float16/latest/blaze_face_short_range.tflite',
        delegate: 'CPU',
      },
      runningMode: 'IMAGE',
      minDetectionConfidence: 0.62,
    });
  })().catch((err) => {
    detectorPromise = null;
    throw err;
  });

  return detectorPromise;
};

/**
 * Analyze an image for a human face using an offscreen normalized canvas.
 * Returns { status: 'found' | 'no_face' | 'unavailable', face?: object }.
 */
export const analyzePortraitFace = async (image) => {
  try {
    const origW = image.naturalWidth || image.width;
    const origH = image.naturalHeight || image.height;
    if (!origW || !origH) return { status: 'no_face' };

    const detector = await getFaceDetector();

    // Normalize onto an offscreen canvas so CSS sizing never affects inference
    const maxDim = 960;
    const scale = Math.min(1, maxDim / Math.max(origW, origH));
    const cw = Math.max(64, Math.round(origW * scale));
    const ch = Math.max(64, Math.round(origH * scale));
    const canvas = document.createElement('canvas');
    canvas.width = cw;
    canvas.height = ch;
    const ctx = canvas.getContext('2d');
    ctx.drawImage(image, 0, 0, cw, ch);

    const result = detector.detect(canvas);
    const detections = result?.detections || [];
    if (!detections.length) return { status: 'no_face' };

    const primary = detections.reduce((best, curr) => {
      const areaBest = (best.boundingBox?.width || 0) * (best.boundingBox?.height || 0);
      const areaCurr = (curr.boundingBox?.width || 0) * (curr.boundingBox?.height || 0);
      return areaCurr > areaBest ? curr : best;
    }, detections[0]);

    const box = primary.boundingBox;
    const score = primary.categories?.[0]?.score ?? 0;
    if (!box || !box.width || !box.height || score < 0.62) {
      return { status: 'no_face' };
    }

    const invScaleX = origW / cw;
    const invScaleY = origH / ch;
    const keypoints = (primary.keypoints || []).map((kp) => ({
      x: kp.x * cw * invScaleX,
      y: kp.y * ch * invScaleY,
    }));

    return {
      status: 'found',
      face: {
        x: box.originX * invScaleX,
        y: box.originY * invScaleY,
        width: box.width * invScaleX,
        height: box.height * invScaleY,
        confidence: score,
        keypoints,
      },
    };
  } catch (error) {
    console.warn('MediaPipe face detection unavailable:', error);
    return { status: 'unavailable' };
  }
};

export const detectFace = async (image) => {
  const res = await analyzePortraitFace(image);
  return res.status === 'found' ? res.face : null;
};

/**
 * Compute an ICAO / Passport-compliant crop box around a detected face,
 * centering horizontally on the nose/eyes and placing the eye line around ~42% height.
 */
export const computeBiometricPassportCrop = (face, imgW, imgH, ratioStr = '35:45') => {
  if (!face || !imgW || !imgH) return null;

  let targetRatio = 35 / 45;
  if (ratioStr && ratioStr !== 'Free') {
    const [rw, rh] = ratioStr.split(':').map(Number);
    if (rw > 0 && rh > 0) targetRatio = rw / rh;
  }

  let cropH = Math.min(imgH, Math.max(80, face.height * 2.15));
  let cropW = cropH * targetRatio;

  if (cropW > imgW) {
    cropW = imgW;
    cropH = cropW / targetRatio;
  }
  if (cropH > imgH) {
    cropH = imgH;
    cropW = cropH * targetRatio;
  }

  const leftEye = face.keypoints?.[0];
  const rightEye = face.keypoints?.[1];

  const faceCenterX =
    leftEye && rightEye
      ? (leftEye.x + rightEye.x) / 2
      : face.x + face.width / 2;

  const eyeY =
    leftEye && rightEye
      ? (leftEye.y + rightEye.y) / 2
      : face.y + face.height * 0.36;

  const rawX = faceCenterX - cropW / 2;
  const rawY = eyeY - cropH * 0.42;

  const x = Math.max(0, Math.min(imgW - cropW, rawX));
  const y = Math.max(0, Math.min(imgH - cropH, rawY));

  let headTiltDeg = 0;
  if (leftEye && rightEye && Math.abs(rightEye.x - leftEye.x) > 4) {
    headTiltDeg =
      Math.round(
        ((Math.atan2(rightEye.y - leftEye.y, rightEye.x - leftEye.x) * 180) / Math.PI) * 10
      ) / 10;
  }

  return {
    x,
    y,
    width: cropW,
    height: cropH,
    headTiltDeg,
    confidence: face.confidence,
  };
};
