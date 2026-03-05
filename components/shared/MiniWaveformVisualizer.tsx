
import React from 'react';

interface MiniWaveformVisualizerProps {
  data: number[] | null;
  progress: number;
  isProcessing?: boolean;
}

const MiniWaveformVisualizer: React.FC<MiniWaveformVisualizerProps> = ({ data, progress, isProcessing = false }) => {
  const width = 200;
  const height = 50;
  const middle = height / 2;

  const createPath = (d: number[] | null): string => {
    if (!d || d.length === 0) return `M0,${middle} L${width},${middle}`;
    
    const step = width / d.length;
    let path = `M0,${middle}`;
    
    // Top half
    for (let i = 0; i < d.length; i++) {
      const val = d[i] * middle * 0.95; // Scale amplitude
      const x = i * step;
      path += ` L${x},${middle - val}`;
    }
    
    path += ` L${width},${middle}`; // Go to the end at midline

    // Bottom half
    for (let i = d.length - 1; i >= 0; i--) {
      const val = d[i] * middle * 0.95;
      const x = i * step;
      path += ` L${x},${middle + val}`;
    }
    
    path += ` L0,${middle}`; // Close the path
    return path;
  };

  const pathData = createPath(data);
  const progressWidth = width * progress;

  return (
    <div className="bg-black/30 rounded h-16 w-full flex items-center justify-center relative overflow-hidden border border-white/5">
      <svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
        <defs>
          <linearGradient id="miniWfGradient" x1="0%" y1="0%" x2="100%" y2="0%">
            <stop offset="0%" stopColor="#00f2ea" />
            <stop offset="100%" stopColor="#8A2BE2" />
          </linearGradient>
          <clipPath id="miniProgressClip">
            <rect x="0" y="0" width={progressWidth} height={height} />
          </clipPath>
        </defs>

        {/* Background Waveform */}
        <path d={pathData} fill="#3a3a5a" opacity="0.4" />

        {/* Progress Waveform */}
        <g clipPath="url(#miniProgressClip)">
          <path d={pathData} fill="url(#miniWfGradient)" />
        </g>
        
        {/* Processing Animation */}
        {isProcessing && (
          <>
            <rect x="0" y="0" width={width} height={height} fill="rgba(0, 0, 0, 0.4)" />
            <rect x="0" y="0" width="15" height={height} fill="rgba(255, 255, 255, 0.2)">
              <animate attributeName="x" from="-15" to={width} dur="1.8s" repeatCount="indefinite" />
            </rect>
          </>
        )}
      </svg>
    </div>
  );
};

export default MiniWaveformVisualizer;
