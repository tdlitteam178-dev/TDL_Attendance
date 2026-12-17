import { useState, useRef, useCallback, useEffect } from 'react';

export function useWebcam() {
  const videoRef = useRef(null);
  const streamRef = useRef(null);
  const [isActive, setIsActive] = useState(false);
  const [capturedImage, setCapturedImage] = useState(null);
  const [capturedBlob, setCapturedBlob] = useState(null);
  const [error, setError] = useState(null);
  const [loading, setLoading] = useState(false);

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

  const startStream = useCallback(async () => {
    setError(null);
    setLoading(true);
    setCapturedImage(null);
    setCapturedBlob(null);

    // Check MediaDevices API
    if (!navigator.mediaDevices || !navigator.mediaDevices.getUserMedia) {
      setError('Camera access is not supported by this browser. Please use Chrome or Edge.');
      setLoading(false);
      return false;
    }

    try {
      let stream;
      try {
        stream = await navigator.mediaDevices.getUserMedia({
          video: {
            width: { ideal: 640 },
            height: { ideal: 480 },
            facingMode: 'user',
          },
          audio: false,
        });
      } catch (constraintErr) {
        if (constraintErr.name === 'OverconstrainedError' || constraintErr.name === 'NotFoundError') {
          // Fallback for built-in laptop webcams that don't expose facingMode/resolution constraints
          stream = await navigator.mediaDevices.getUserMedia({
            video: true,
            audio: false,
          });
        } else {
          throw constraintErr;
        }
      }

      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
      }
      setIsActive(true);
      setLoading(false);
      return true;
    } catch (err) {
      console.error('Camera error:', err);
      let errMsg = 'Failed to activate webcam. Please check your camera connection.';
      if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
        errMsg = 'Camera permission denied. Please allow camera permissions in your browser address bar.';
      } else if (err.name === 'NotFoundError' || err.name === 'DevicesNotFoundError') {
        errMsg = 'No camera detected. On a laptop, check your keyboard camera toggle/privacy shutter and Windows Settings → Privacy & security → Camera (allow desktop apps), or attach a USB webcam.';
      } else if (err.name === 'NotReadableError' || err.name === 'TrackStartError') {
        errMsg = 'Webcam is currently in use by another application (e.g., Zoom, Teams, or Camera app).';
      } else if (err.name === 'OverconstrainedError') {
        errMsg = 'Your camera does not support the requested video settings.';
      }
      setError(errMsg);
      setLoading(false);
      return false;
    }
  }, []);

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

    // Generate binary Blob
    canvas.toBlob((blob) => {
      setCapturedBlob(blob);
    }, 'image/jpeg', 0.9);

    // Stop video stream after capture
    stopStream();
    return dataUrl;
  }, [stopStream]);

  const retake = useCallback(async () => {
    setCapturedImage(null);
    setCapturedBlob(null);
    await startStream();
  }, [startStream]);

  // Clean up when unmounting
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
    startStream,
    stopStream,
    capturePhoto,
    retake,
  };
}
