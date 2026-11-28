import React, { useState, useRef } from 'react';
import { Camera, FolderOpen, RefreshCw, Trash2, X, AlertTriangle } from 'lucide-react';

interface EvidencePhotoPickerProps {
  value: string | null;
  onChange: (photoDataUrl: string | null, fileName?: string) => void;
  className?: string;
}

export const EvidencePhotoPicker: React.FC<EvidencePhotoPickerProps> = ({
  value,
  onChange,
  className = '',
}) => {
  const [fileName, setFileName] = useState<string>('incident_photo.jpg');
  const [cameraError, setCameraError] = useState<string | null>(null);
  const [validationError, setValidationError] = useState<string | null>(null);
  const [isCameraActive, setIsCameraActive] = useState<boolean>(false);

  const takePhotoInputRef = useRef<HTMLInputElement | null>(null);
  const browseInputRef = useRef<HTMLInputElement | null>(null);
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const mediaStreamRef = useRef<MediaStream | null>(null);

  const processFile = (file: File) => {
    setValidationError(null);
    setCameraError(null);

    // Validate type: JPG, JPEG, PNG, WEBP
    const validTypes = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (!validTypes.includes(file.type.toLowerCase())) {
      setValidationError('Invalid format. Please select a JPG, JPEG, PNG, or WEBP photo.');
      return;
    }

    // Validate size (max 5MB)
    if (file.size > 5 * 1024 * 1024) {
      setValidationError('Image size exceeds 5MB limit. Please select a smaller photo.');
      return;
    }

    const reader = new FileReader();
    reader.onload = (e) => {
      const result = e.target?.result as string;
      if (result) {
        setFileName(file.name);
        onChange(result, file.name);
      }
    };
    reader.onerror = () => {
      setValidationError('Failed to read image file.');
    };
    reader.readAsDataURL(file);
  };

  const handleFileChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const files = e.target.files;
    if (files && files.length > 0) {
      processFile(files[0]);
    }
  };

  const handleTakePhoto = async () => {
    setValidationError(null);
    setCameraError(null);

    // Attempt webcam streaming if getUserMedia is supported on desktop
    if (navigator.mediaDevices && navigator.mediaDevices.getUserMedia) {
      try {
        const stream = await navigator.mediaDevices.getUserMedia({
          video: { facingMode: 'environment', width: { ideal: 1280 }, height: { ideal: 720 } },
        });
        mediaStreamRef.current = stream;
        setIsCameraActive(true);
        setTimeout(() => {
          if (videoRef.current) {
            videoRef.current.srcObject = stream;
            videoRef.current.play().catch(() => {});
          }
        }, 100);
        return;
      } catch (err: any) {
        console.warn('Camera stream error, falling back to capture input:', err);
        if (err.name === 'NotAllowedError' || err.name === 'PermissionDeniedError') {
          setCameraError('Camera access was denied. You can use Browse instead.');
          return;
        }
      }
    }

    // Fallback to HTML5 capture input for mobile devices
    if (takePhotoInputRef.current) {
      takePhotoInputRef.current.click();
    } else {
      setCameraError('Camera capture is unavailable on this device. Use Browse to select a photo.');
    }
  };

  const captureCameraSnapshot = () => {
    if (!videoRef.current) return;
    const video = videoRef.current;
    const canvas = document.createElement('canvas');
    canvas.width = video.videoWidth || 640;
    canvas.height = video.videoHeight || 480;
    const ctx = canvas.getContext('2d');
    if (ctx) {
      ctx.drawImage(video, 0, 0, canvas.width, canvas.height);
      const dataUrl = canvas.toDataURL('image/jpeg', 0.85);
      const name = `captured_photo_${Date.now()}.jpg`;
      setFileName(name);
      onChange(dataUrl, name);
      stopCameraStream();
    }
  };

  const stopCameraStream = () => {
    if (mediaStreamRef.current) {
      mediaStreamRef.current.getTracks().forEach((track) => track.stop());
      mediaStreamRef.current = null;
    }
    setIsCameraActive(false);
  };

  const handleBrowsePhoto = () => {
    setValidationError(null);
    setCameraError(null);
    if (browseInputRef.current) {
      browseInputRef.current.click();
    }
  };

  const handleRemovePhoto = () => {
    onChange(null);
    setFileName('incident_photo.jpg');
    setValidationError(null);
    setCameraError(null);
    if (takePhotoInputRef.current) takePhotoInputRef.current.value = '';
    if (browseInputRef.current) browseInputRef.current.value = '';
  };

  return (
    <div className={`space-y-2 font-sans ${className}`}>
      <label className="block text-xs font-bold text-zinc-400 uppercase tracking-wider">
        Photo / Evidence <span className="text-zinc-500 font-normal text-[10px] lowercase">(optional)</span>
      </label>

      {/* Camera Live Stream Modal (Desktop WebRTC fallback) */}
      {isCameraActive && (
        <div className="fixed inset-0 z-[250] bg-black/80 backdrop-blur-sm flex items-center justify-center p-4">
          <div className="bg-zinc-900 border border-zinc-700 rounded-2xl p-4 max-w-md w-full flex flex-col gap-3 shadow-2xl animate-in fade-in zoom-in-95">
            <div className="flex items-center justify-between">
              <h4 className="text-xs font-mono font-bold text-zinc-200 uppercase flex items-center gap-2">
                <Camera className="w-4 h-4 text-rose-400" />
                Capture Evidence Photo
              </h4>
              <button
                type="button"
                onClick={stopCameraStream}
                className="text-zinc-400 hover:text-white p-1"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="relative rounded-xl overflow-hidden bg-black aspect-video border border-zinc-800 flex items-center justify-center">
              <video ref={videoRef} autoPlay playsInline className="w-full h-full object-cover" />
            </div>

            <div className="flex items-center justify-between gap-2">
              <button
                type="button"
                onClick={stopCameraStream}
                className="px-3 py-2 rounded-xl bg-zinc-800 hover:bg-zinc-700 text-zinc-300 text-xs font-bold"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={captureCameraSnapshot}
                className="px-4 py-2 rounded-xl bg-rose-600 hover:bg-rose-500 text-white text-xs font-bold flex items-center gap-2 shadow-lg shadow-rose-600/30"
              >
                <Camera className="w-4 h-4" />
                <span>Snap Photo</span>
              </button>
            </div>
          </div>
        </div>
      )}

      {!value ? (
        <div className="flex flex-col gap-2">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={handleTakePhoto}
              className="flex-1 py-2.5 px-3 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-zinc-200 hover:text-white text-xs font-bold flex items-center justify-center gap-2 transition-all active:scale-95 shadow-sm"
            >
              <Camera className="w-4 h-4 text-rose-400" />
              <span>📷 Take Photo</span>
            </button>

            <button
              type="button"
              onClick={handleBrowsePhoto}
              className="flex-1 py-2.5 px-3 rounded-xl bg-zinc-950 hover:bg-zinc-800 border border-zinc-800 hover:border-zinc-700 text-zinc-200 hover:text-white text-xs font-bold flex items-center justify-center gap-2 transition-all active:scale-95 shadow-sm"
            >
              <FolderOpen className="w-4 h-4 text-cyan-400" />
              <span>📁 Browse</span>
            </button>
          </div>

          {cameraError && (
            <div className="p-2.5 bg-rose-950/40 border border-rose-900/60 rounded-xl text-[11px] text-rose-300 flex items-start justify-between gap-2 animate-fadeIn">
              <div className="flex items-start gap-1.5">
                <AlertTriangle className="w-4 h-4 text-rose-400 shrink-0 mt-0.5" />
                <span>{cameraError}</span>
              </div>
              <button
                type="button"
                onClick={() => setCameraError(null)}
                className="text-rose-400 hover:text-white text-xs font-bold shrink-0"
              >
                ✕
              </button>
            </div>
          )}

          {validationError && (
            <div className="p-2.5 bg-amber-950/40 border border-amber-900/60 rounded-xl text-[11px] text-amber-300 flex items-center gap-1.5 animate-fadeIn">
              <AlertTriangle className="w-4 h-4 text-amber-400 shrink-0" />
              <span>{validationError}</span>
            </div>
          )}
        </div>
      ) : (
        <div className="bg-zinc-950/90 border border-zinc-800 rounded-xl p-2.5 flex items-center gap-3 shadow-inner">
          <div className="w-14 h-14 rounded-lg bg-zinc-900 border border-zinc-700 overflow-hidden shrink-0 relative group">
            <img src={value} alt="Evidence preview" className="w-full h-full object-cover" />
          </div>
          <div className="flex-1 min-w-0">
            <span className="text-[10px] font-mono text-zinc-400 block uppercase tracking-wider">Selected:</span>
            <p className="text-xs font-bold text-zinc-100 truncate font-mono">{fileName}</p>
            <span className="text-[10px] text-emerald-400 font-medium flex items-center gap-1 mt-0.5">
              ✓ Attached as evidence
            </span>
          </div>
          <div className="flex items-center gap-1 shrink-0">
            <button
              type="button"
              onClick={handleBrowsePhoto}
              className="px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-cyan-300 text-[11px] font-bold flex items-center gap-1 transition-colors"
              title="Change Photo"
            >
              <RefreshCw className="w-3 h-3" />
              <span>Change</span>
            </button>
            <button
              type="button"
              onClick={handleRemovePhoto}
              className="px-2.5 py-1.5 rounded-lg bg-zinc-900 hover:bg-zinc-800 border border-zinc-700 text-rose-400 hover:text-rose-300 text-[11px] font-bold flex items-center gap-1 transition-colors"
              title="Remove Photo"
            >
              <Trash2 className="w-3 h-3" />
              <span>Remove</span>
            </button>
          </div>
        </div>
      )}

      {/* Hidden File Inputs */}
      <input
        ref={takePhotoInputRef}
        type="file"
        accept="image/*"
        capture="environment"
        className="hidden"
        onChange={handleFileChange}
      />
      <input
        ref={browseInputRef}
        type="file"
        accept="image/*,.jpg,.jpeg,.png,.webp"
        className="hidden"
        onChange={handleFileChange}
      />
    </div>
  );
};

export default EvidencePhotoPicker;
