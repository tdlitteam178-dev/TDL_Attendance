import { useState, useRef, useCallback, useEffect } from 'react';

export function useWebcam() {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [isActive, setIsActive] = useState(false);
  const [capturedImage, setCapturedImage] = useState(null);
  const [capturedBlob, setCapturedBlob] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);
  const [devices, setDevices] = useState([]);
  const [selectedDeviceId, setSelectedDeviceId] = useState('');

  const stopStream = useCallback(() => {
    if (streamRef.current) {
      streamRef.current.getTracks().forEach((track) => track.stop());
      streamRef.current = null;
    }
    if (videoRef.current) {
      videoRef.current.srcObject = null;
    }
    setIsActive(false);
  }, []);

  const startStream = useCallback(async (preferredDeviceId) => {
    stopStream();
    setError(null);
    setLoading(true);
    setCapturedImage(null);
    setCapturedBlob(null);

    // Check MediaDevices API (requires HTTPS or localhost)
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError('Camera access requires HTTPS and a modern browser (Chrome or Edge).');
      setLoading(false);
      return false;
    }

    let videoInputs = [];
    try {
      const allDevices = await navigator.mediaDevices.enumerateDevices();
      videoInputs = allDevices.filter((d) => d.kind === 'videoinput');
      setDevices(videoInputs);
    } catch {
      // Ignore enumerateDevices failure and attempt getUserMedia directly
    }

    const tryConstraintsList = [];
    if (preferredDeviceId) {
      tryConstraintsList.push({ video: { deviceId: { exact: preferredDeviceId } }, audio: false });
    }
    tryConstraintsList.push(
      { video: { width: { ideal: 640 }, height: { ideal: 480 }, facingMode: 'user' }, audio: false },
      { video: true, audio: false }
    );
    // Also try each enumerated camera individually in case the default one fails (e.g. IR camera)
    for (const dev of videoInputs) {
      if (dev.deviceId && dev.deviceId !== preferredDeviceId) {
        tryConstraintsList.push({ video: { deviceId: { exact: dev.deviceId } }, audio: false });
      }
    }

    let stream = null;
    let lastError = null;

    for (const constraints of tryConstraintsList) {
      try {
        stream = await navigator.mediaDevices.getUserMedia(constraints);
        break;
      } catch (err) {
        lastError = err;
        // Stop immediately on explicit permission denial
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          break;
        }
      }
    }

    if (stream) {
      streamRef.current = stream;
      const activeTrack = stream.getVideoTracks()[0];
      const activeId = activeTrack?.getSettings?.().deviceId;
      if (activeId) {
        setSelectedDeviceId(activeId);
      }

      // Refresh device labels now that camera permission is granted
      try {
        const refreshed = await navigator.mediaDevices.enumerateDevices();
        setDevices(refreshed.filter((d) => d.kind === 'videoinput'));
      } catch {
        // ignore
      }

      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play().catch(() => {});
      }
      setIsActive(true);
      setLoading(false);
      return true;
    }

    const err = lastError || new Error('Camera unavailable');
    console.error('Camera error:', err, 'Detected videoinputs:', videoInputs.length);

    let errMsg = `Failed to activate webcam (${err.name || 'Error'}).`;
    if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
      errMsg = 'Camera permission denied. Allow camera access in your browser address bar and Windows Privacy settings.';
    } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
      errMsg = `Browser detected ${videoInputs.length} camera(s) (${err.name}). Enable "Let desktop apps access your camera" in Windows Settings → Privacy & security → Camera, check Device Manager → Cameras, or attach a USB webcam.`;
    } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
      errMsg = 'Webcam is currently in use by another application (e.g., Teams, Zoom, or Windows Camera). Close it and click Retry.';
    }

    setError(errMsg);
    setLoading(false);
    return false;
  }, [stopStream]);

  const capturePhoto = useCallback(() => {
    if (!videoRef.current) return null;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;

    const ctx = canvas.getContext('2d');
    ctx.drawImage(video, 0, 0, canvas.width, canvas.height);

    const dataUrl = canvas.toDataURL('image/jpeg', 0.9);
    setCapturedImage(dataUrl);

    canvas.toBlob((blob) => {
      setCapturedBlob(blob);
    }, 'image/jpeg', 0.9);

    stopStream();
    return dataUrl;
  }, [stopStream]);

  const retake = useCallback(async () => {
    setCapturedImage(null);
    setCapturedBlob(null);
    await startStream(selectedDeviceId || undefined);
  }, [startStream, selectedDeviceId]);

  useEffect(() => {
    return () => {
      stopStream();
    };
  }, [stopStream]);

  return {
    videoRef,
    isActive,
    loading,
    error,
    capturedImage,
    capturedBlob,
    devices,
    selectedDeviceId,
    startStream,
    stopStream,
    capturePhoto,
    retake,
  };
}
