import { useEffect, useRef } from 'react';

export function VideoCall({ stream, isMuted = false, label, size = 'medium' }) {
  const videoRef = useRef(null);

  useEffect(() => {
    if (videoRef.current && stream) {
      videoRef.current.srcObject = stream;
    }
  }, [stream]);

  const sizeClasses = {
    small: 'w-48 h-36',
    medium: 'w-96 h-72',
    large: 'w-full h-full',
  };

  return (
    <div className={`relative ${sizeClasses[size]} bg-black border border-border`}>
      <video
        ref={videoRef}
        autoPlay
        playsInline
        muted={isMuted}
        className="w-full h-full object-cover"
      />
      {label && (
        <div className="absolute bottom-2 left-2 bg-white px-2 py-1 text-sm font-medium">
          {label}
        </div>
      )}
    </div>
  );
}
