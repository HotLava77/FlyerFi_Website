import React from "react";

interface ScanModalProps {
  videoRef: React.RefObject<HTMLVideoElement>;
  canvasRef: React.RefObject<HTMLCanvasElement>;
  onCancel: () => void;
}

export function ScanModal({ videoRef, canvasRef, onCancel }: ScanModalProps) {
  return (
    <div className="ff-scan-modal">
      <canvas ref={canvasRef} style={{ display: "none" }} />
      <div className="ff-scan-inner">
        <div className="ff-scan-lbl">
          Point camera at the QR code on the flyer
        </div>
        <div className="ff-vid-wrap">
          <video
            ref={videoRef}
            autoPlay
            playsInline
            muted
            style={{ borderRadius: 18 }}
          />
          <div className="ff-scan-box-wrap">
            <div className="ff-scan-box" />
          </div>
        </div>
        <button className="ff-scan-cancel" onClick={onCancel}>
          Cancel
        </button>
      </div>
    </div>
  );
}
