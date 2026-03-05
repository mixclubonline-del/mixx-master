

import React, { useRef, useCallback } from 'react';
import Knob from './shared/Knob';
import Equalizer from './shared/Equalizer';
import { MixxPortState } from '../types';

const Slider: React.FC<{ value: number, onChange: (newValue: number) => void, isGlowing?: boolean }> = ({ value, onChange, isGlowing }) => {
  const sliderRef = useRef<HTMLDivElement>(null);

  const handleMouseMove = useCallback((e: MouseEvent) => {
    if (!sliderRef.current) return;
    const rect = sliderRef.current.getBoundingClientRect();
    const percent = 100 - ((e.clientY - rect.top) / rect.height) * 100;
    onChange(Math.max(0, Math.min(100, percent)));
  }, [onChange]);

  const handleMouseUp = useCallback(() => {
    window.removeEventListener('mousemove', handleMouseMove);
    window.removeEventListener('mouseup', handleMouseUp);
  }, [handleMouseMove]);

  const handleMouseDown = (e: React.MouseEvent) => {
    e.preventDefault();
    handleMouseMove(e.nativeEvent as MouseEvent);
    window.addEventListener('mousemove', handleMouseMove);
    window.addEventListener('mouseup', handleMouseUp);
  };

  return (
    <div 
      ref={sliderRef}
      onMouseDown={handleMouseDown}
      className={`relative w-4 h-24 bg-black/30 rounded-full overflow-hidden cursor-ns-resize transition-all duration-300 ${isGlowing ? 'shadow-[0_0_15px_2px_rgba(192,132,252,0.7)]' : ''}`}
    >
      <div
        className="absolute bottom-0 left-0 right-0 bg-gradient-to-t from-[#ff00e5] to-[#8A2BE2]"
        style={{ height: `${value}%` }}
      ></div>
      <div className="absolute top-1/2 left-1/2 -translate-x-1/2 -translate-y-1/2 w-full h-1 bg-white/50 pointer-events-none"></div>
    </div>
  );
};

interface MixxPortPanelProps {
  state: MixxPortState;
  onKnobChange: (label: string, value: number) => void;
  onFaderChange: (index: number, value: number) => void;
  lastAIChange: { type: 'knob' | 'fader', id: string } | null;
}

const MixxPortPanel: React.FC<MixxPortPanelProps> = ({ state, onKnobChange, onFaderChange, lastAIChange }) => {
  return (
    <div className="bg-[#12112A]/50 border border-white/10 rounded-lg p-6 backdrop-blur-sm flex flex-col justify-between h-full">
      <div>
        <h2 className="text-xl font-medium text-white mb-4">MixxPort</h2>
        <div className="flex gap-6">
          <div className="flex flex-col justify-around gap-4">
            {state.knobs.map(knob => (
              <div key={knob.label} className="flex flex-col items-center gap-2">
                <Knob 
                  value={knob.value} 
                  size={60} 
                  onChange={(newValue) => onKnobChange(knob.label, newValue)}
                  isGlowing={lastAIChange?.type === 'knob' && lastAIChange.id === `MixxPort Knobs-${knob.label}`}
                />
                <span className="text-xs text-gray-300">{knob.label}</span>
              </div>
            ))}
          </div>
          <div className="flex-1">
            <Equalizer />
          </div>
        </div>
      </div>
      <div className="mt-8 flex justify-between px-4">
        {state.sliders.map((val, i) => (
          <Slider 
            key={i} 
            value={val} 
            onChange={(newValue) => onFaderChange(i, newValue)}
            isGlowing={lastAIChange?.type === 'fader' && lastAIChange.id === `fader-${i}`}
          />
        ))}
      </div>
       <div className="mt-8 flex justify-center items-center gap-4">
          <div className="w-24 h-24 rounded-full bg-black/20 border-2 border-[#ff00e5]/50 flex items-center justify-center cursor-pointer hover:border-[#ff00e5] transition-colors">
              <div className="w-20 h-20 rounded-full bg-black/30"></div>
          </div>
          <div className="flex flex-col gap-2">
            <div className="w-10 h-10 rounded-full bg-black/20 border-2 border-white/20"></div>
            <div className="w-10 h-10 rounded-full bg-black/20 border-2 border-white/20"></div>
            <div className="w-10 h-10 rounded-full bg-black/20 border-2 border-white/20"></div>
          </div>
      </div>
    </div>
  );
};

export default MixxPortPanel;
