
import React from 'react';

interface WaveformProps {
  data: number[] | null;
  progress: number;
}

const Waveform: React.FC<WaveformProps> = ({ data, progress }) => {
  const width = 600;
  const height = 100;
  const middle = height / 2;

  const createPath = (d: number[] | null, mirrored: boolean): string => {
    if (!d || d.length === 0) {
      // Default flat line
      return `M0,${middle} L${width},${middle}`;
    }
    const step = width / d.length;
    let path = `M0,${middle}`;
    for (let i = 0; i < d.length; i++) {
      const val = d[i] * middle * 0.8; // Scale amplitude
      const x = i * step;
      const y = middle + (mirrored ? val : -val);
      path += ` L${x},${y}`;
    }
    path += ` L${width},${middle}`;
    return path;
  };
  
  const pathData = createPath(data, false);
  const mirroredPathData = createPath(data, true);

  return (
    <div className="bg-[#12112A]/50 border border-white/10 rounded-lg p-4 h-40 flex items-center justify-center backdrop-blur-sm">
      <svg width="100%" height="100%" viewBox={`0 0 ${width} ${height}`} preserveAspectRatio="none">
        <defs>
          <linearGradient id="waveformGradient" x1="0%" y1="50%" x2="100%" y2="50%">
            <stop offset="0%" style={{ stopColor: '#00f2ea', stopOpacity: 1 }} />
            <stop offset="50%" style={{ stopColor: '#8A2BE2', stopOpacity: 1 }} />
            <stop offset="100%" style={{ stopColor: '#ff00e5', stopOpacity: 1 }} />
          </linearGradient>
           <clipPath id="progressClip">
            <rect x="0" y="0" width={width * progress} height={height} />
          </clipPath>
        </defs>

        {/* Unplayed part */}
        <g opacity="0.4">
          <path d={pathData} stroke="#8A2BE2" strokeWidth="1" fill="none" />
          <path d={mirroredPathData} stroke="#8A2BE2" strokeWidth="1" fill="none" />
        </g>
        
        {/* Played part */}
        <g clipPath="url(#progressClip)">
            <path d={pathData} stroke="url(#waveformGradient)" strokeWidth="1.5" fill="none" />
            <path d={mirroredPathData} stroke="url(#waveformGradient)" strokeWidth="1.5" fill="none" />
        </g>
      </svg>
    </div>
  );
};

export default Waveform;
