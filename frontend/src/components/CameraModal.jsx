import React, { useEffect, useState } from 'react';
import { useWebcam } from '../hooks/useWebcam.js';
import { Camera, RefreshCw, CheckCircle, AlertTriangle, X, ShieldAlert } from 'lucide-react';

export function CameraModal({ isOpen, onClose, onConfirm, type = 'check-in', loading = false }) {
  const {
    videoRef,
    isActive,
    loading: cameraLoading,
    error,
    capturedImage,
    capturedBlob,
    devices,
    selectedDeviceId,
    startStream,
    stopStream,
    capturePhoto,
    retake,
  } = useWebcam();

  const [submitting, setSubmitting] = useState(false);

  useEffect(() => {
    if (isOpen) {
      startStream();
    } else {
      stopStream();
    }
  }, [isOpen, startStream, stopStream]);

  if (!isOpen) return null;

  const handleCapture = () => {
    capturePhoto();
  };

  const handleConfirm = async () => {
    if (!capturedBlob) return;
    setSubmitting(true);
    try {
      await onConfirm(capturedBlob);
      onClose();
    } catch (err) {
      // Keep modal open so error can be resolved
    } finally {
      setSubmitting(false);
    }
  };

  const isCheckIn = type === 'check-in';
  const title = isCheckIn ? 'Mark Attendance: Check-In' : 'Mark Attendance: Check-Out';

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4 bg-slate-900/70 backdrop-blur-xs animate-in fade-in duration-200">
      <div className="bg-white rounded-2xl max-w-lg w-full overflow-hidden shadow-2xl border border-slate-200 flex flex-col">
        {/* Modal Header */}
        <div className="px-6 py-4 bg-slate-900 text-white flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Camera className="w-5 h-5 text-amber-400" />
            <h3 className="font-bold text-base tracking-tight">{title}</h3>
          </div>
          <button
            onClick={onClose}
            disabled={submitting || loading}
            className="text-slate-400 hover:text-white transition-colors p-1 rounded-lg hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        {/* Modal Body: Camera Viewport */}
        <div className="p-6 flex flex-col items-center">
          {error ? (
            <div className="w-full bg-rose-50 border border-rose-200 rounded-xl p-6 text-center my-4">
              <ShieldAlert className="w-12 h-12 text-rose-500 mx-auto mb-3" />
              <h4 className="font-bold text-rose-900 mb-1">Webcam Access Error</h4>
              <p className="text-sm text-rose-700 leading-relaxed mb-4">{error}</p>
              <button
                type="button"
                onClick={() => startStream(selectedDeviceId || undefined)}
                className="inline-flex items-center gap-2 px-4 py-2 bg-rose-600 hover:bg-rose-700 text-white rounded-lg text-sm font-semibold shadow-xs"
              >
                <RefreshCw className="w-4 h-4" />
                Retry Camera
              </button>
            </div>
          ) : (
            <>
              {!capturedImage && devices.length > 1 && (
                <div className="w-full mb-3 flex items-center justify-between gap-2">
                  <label className="text-xs font-semibold text-slate-600 shrink-0">Camera:</label>
                  <select
                    value={selectedDeviceId}
                    onChange={(e) => startStream(e.target.value)}
                    className="w-full px-3 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-700"
                  >
                    {devices.map((d, idx) => (
                      <option key={d.deviceId || idx} value={d.deviceId}>
                        {d.label || `Camera ${idx + 1}`}
                      </option>
                    ))}
                  </select>
                </div>
              )}
              <div className="relative w-full aspect-4/3 bg-slate-950 rounded-xl overflow-hidden flex items-center justify-center border-2 border-slate-800 shadow-inner">
              {capturedImage ? (
                // Display captured photo preview
                <img
                  src={capturedImage}
                  alt="Captured Attendance Preview"
                  className="w-full h-full object-cover"
                />
              ) : (
                // Live Video Stream
                <>
                  <video
                    ref={videoRef}
                    autoPlay
                    playsInline
                    muted
                    className="w-full h-full object-cover"
                  />
                  {cameraLoading && (
                    <div className="absolute inset-0 flex flex-col items-center justify-center bg-slate-900/80 text-white gap-2">
                      <RefreshCw className="w-8 h-8 animate-spin text-blue-500" />
                      <span className="text-xs font-semibold">Connecting to Webcam...</span>
                    </div>
                  )}
                  {/* Facial Guide Box */}
                  <div className="absolute inset-6 border-2 border-dashed border-white/40 rounded-2xl pointer-events-none flex items-center justify-center">
                    <span className="text-[11px] font-semibold text-white/70 bg-black/40 px-2 py-0.5 rounded-md backdrop-blur-xs">
                      Position face inside frame
                    </span>
                  </div>
                </>
              )}
            </div>
            </>
          )}

          <p className="text-xs text-slate-500 text-center mt-3">
            {capturedImage
              ? 'Please review your photo and confirm to record your official attendance timestamp.'
              : 'Attendance requires a live photo capture from your built-in or connected camera. File uploads are disabled.'}
          </p>
        </div>

        {/* Modal Footer Controls */}
        <div className="px-6 py-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between gap-3">
          <button
            type="button"
            onClick={onClose}
            disabled={submitting || loading}
            className="px-4 py-2 text-sm font-semibold text-slate-600 hover:text-slate-800 hover:bg-slate-200/60 rounded-lg transition-colors"
          >
            Cancel
          </button>

          <div className="flex items-center gap-3">
            {capturedImage ? (
              <>
                <button
                  type="button"
                  onClick={retake}
                  disabled={submitting || loading}
                  className="inline-flex items-center gap-1.5 px-4 py-2 bg-white border border-slate-300 text-slate-700 hover:bg-slate-100 rounded-lg text-sm font-semibold transition-colors shadow-xs"
                >
                  <RefreshCw className="w-4 h-4" />
                  Retake Photo
                </button>
                <button
                  type="button"
                  onClick={handleConfirm}
                  disabled={submitting || loading}
                  className={`inline-flex items-center gap-1.5 px-5 py-2 text-white rounded-lg text-sm font-bold shadow-md transition-all ${
                    isCheckIn
                      ? 'bg-emerald-600 hover:bg-emerald-700 shadow-emerald-600/20'
                      : 'bg-blue-600 hover:bg-blue-700 shadow-blue-600/20'
                  }`}
                >
                  {submitting || loading ? (
                    <>
                      <RefreshCw className="w-4 h-4 animate-spin" />
                      Saving Attendance...
                    </>
                  ) : (
                    <>
                      <CheckCircle className="w-4 h-4" />
                      Confirm Attendance
                    </>
                  )}
                </button>
              </>
            ) : (
              <button
                type="button"
                onClick={handleCapture}
                disabled={!isActive || cameraLoading || Boolean(error)}
                className="inline-flex items-center gap-2 px-6 py-2.5 bg-[#0B1B36] hover:bg-slate-800 text-white rounded-xl text-sm font-bold shadow-md shadow-slate-900/20 hover:scale-[1.02] active:scale-95 transition-all disabled:opacity-50 disabled:pointer-events-none"
              >
                <Camera className="w-4 h-4 text-amber-400" />
                Capture Photo
              </button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
