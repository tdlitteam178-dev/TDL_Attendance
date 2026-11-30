import React, { useState, useEffect } from 'react';
import { api } from '../services/api.js';
import { RefreshCw, ImageOff } from 'lucide-react';

export function SecureImage({ src, alt, className = '', fallbackText = 'Photograph could not be loaded' }) {
  const [blobUrl, setBlobUrl] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    let active = true;
    let objectUrl = null;

    if (!src) {
      setLoading(false);
      setError(true);
      return;
    }

    setLoading(true);
    setError(false);

    // Fetch binary stream using Axios with Authorization Bearer token
    api.get(src, { responseType: 'blob' })
      .then((blob) => {
        if (!active) return;
        objectUrl = URL.createObjectURL(blob);
        setBlobUrl(objectUrl);
        setLoading(false);
      })
      .catch((err) => {
        if (!active) return;
        console.error('Failed to load secure image:', err);
        setError(true);
        setLoading(false);
      });

    return () => {
      active = false;
      if (objectUrl) {
        URL.revokeObjectURL(objectUrl);
      }
    };
  }, [src]);

  if (loading) {
    return (
      <div className={`flex flex-col items-center justify-center bg-slate-950 text-white gap-2 p-8 ${className}`}>
        <RefreshCw className="w-8 h-8 animate-spin text-amber-400" />
        <span className="text-xs font-semibold text-slate-300">Retrieving photo from Google Drive...</span>
      </div>
    );
  }

  if (error || !blobUrl) {
    return (
      <div className={`flex flex-col items-center justify-center bg-slate-900 text-slate-400 gap-2 p-8 text-center ${className}`}>
        <ImageOff className="w-8 h-8 text-slate-500 mb-1" />
        <span className="text-xs font-semibold text-slate-300">{fallbackText}</span>
        <span className="text-[11px] text-slate-500">The file might have been removed or session expired.</span>
      </div>
    );
  }

  return <img src={blobUrl} alt={alt} className={className} />;
}
