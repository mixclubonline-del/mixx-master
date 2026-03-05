

import React, { useRef, useCallback } from 'react';

interface KnobProps {
  value: number; // 0-100
  size?: number;
  onChange: (newValue: number) => void;
  isGlowing?: boolean;
}

const Knob: React.FC<KnobProps> = ({ value, size = 50, onChange, isGlowing }) => {
  const knobRef = useRef<HTMLDivElement>(null);
  
  const handleInteraction = useCallback((clientX: number, clientY: number) => {
    if (!knobRef.current) return;
    const rect = knobRef.current.getBoundingClientRect();
    const centerX = rect.left + rect.width / 2;
    const centerY = rect.top + rect.height / 2;
    const dx = clientX - centerX;
    const dy = clientY - centerY;
    
    // Calculate angle and convert to degrees
    let angle = Math.atan2(dy, dx) * (180 / Math.PI);
    angle -= 90; // Rotate so 0 is at the top
    if (angle < 0) angle += 360;

    // Clamp to 270 degree range (-135 to 135 from vertical)
    if (angle > 135 && angle < 225) {
      return; // Dead zone at the bottom
    }
    
    let finalAngle = angle;
    if (angle >= 225) {
      finalAngle = angle - 360; // Map 225-360 to -135-0
    }

    // Convert angle (-135 to 135) to value (0-100)
    const newValue = Math.round(((finalAngle + 135) / 270) * 100);
    onChange(Math.max(0, Math.min(100, newValue)));

  }, [onChange]);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    handleInteraction(e.clientX, e.clientY);
  }, [handleInteraction]);

  const handleMouseUp = useCallback(() => {
    window.removeEventListener('mousemove', handleMouseMove);
    window.removeEventListener('mouseup', handleMouseUp);
  }, [handleMouseMove]);

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };
  
  const rotation = (value / 100) * 270 - 135;
  const strokeWidth = size * 0.15;
  const radius = (size - strokeWidth) / 2;
  const circumference = 2 * Math.PI * radius;
  const arcLength = (circumference * 270) / 360; // 270 degrees arc
  const strokeDashoffset = arcLength - (value / 100) * arcLength;

  return (
    <div 
      ref={knobRef}
      style={{ width: size, height: size }} 
      className="relative flex items-center justify-center cursor-pointer touch-none"
      onMouseDown={handleMouseDown}
    >
      <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} className="-rotate-90">
        <defs>
          <linearGradient id="knobGradient" x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" style={{ stopColor: '#ff00e5' }} />
            <stop offset="100%" style={{ stopColor: '#8A2BE2' }} />
          </linearGradient>
          <filter id="glow" x="-50%" y="-50%" width="200%" height="200%">
            <feDropShadow dx="0" dy="0" stdDeviation="3" floodColor="rgba(192, 132, 252, 0.7)" />
          </filter>
        </defs>
        {/* Background track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="#333"
          strokeWidth={strokeWidth}
          strokeDasharray={arcLength}
          strokeDashoffset={0}
          transform={`rotate(135 ${size / 2} ${size / 2})`}
          strokeLinecap="round"
        />
        {/* Value track */}
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          fill="none"
          stroke="url(#knobGradient)"
          strokeWidth={strokeWidth}
          strokeDasharray={arcLength}
          strokeDashoffset={strokeDashoffset}
          transform={`rotate(135 ${size / 2} ${size / 2})`}
          strokeLinecap="round"
          style={{ transition: 'stroke-dashoffset 0.1s, filter 0.3s' }}
          filter={isGlowing ? "url(#glow)" : "none"}
        />
      </svg>
      {/* Indicator line inside */}
      <div 
        className="absolute w-px h-1/3 bg-white/70 origin-bottom pointer-events-none"
        style={{ transform: `rotate(${rotation}deg)`, bottom: '50%' }}
      ></div>
    </div>
  );
};

export default Knob;
