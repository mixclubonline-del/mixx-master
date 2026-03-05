

import React from 'react';
import Knob from './shared/Knob';
import { AIControlGroupState, ControlGroupState } from '../types';

interface ControlGroupProps {
  title: string;
  controls: { label: string; value: number }[];
  onControlChange: (label: string, value: number) => void;
  lastAIChange: { type: 'knob' | 'fader', id: string } | null;
}

const ControlGroup: React.FC<ControlGroupProps> = ({ title, controls, onControlChange, lastAIChange }) => (
  <div>
    <h3 className="text-gray-400 text-sm mb-3">{title}</h3>
    <div className="flex items-center justify-between gap-4">
      {controls.map(control => (
        <div key={control.label} className="flex flex-col items-center gap-2">
          <Knob 
            value={control.value} 
            onChange={(newValue) => onControlChange(control.label, newValue)}
            isGlowing={lastAIChange?.type === 'knob' && lastAIChange.id === `${title}-${control.label}`}
          />
          <span className="text-xs text-gray-300">{control.label}</span>
        </div>
      ))}
    </div>
  </div>
);

interface AIControlGroupProps {
  group: AIControlGroupState;
  onControlChange: (label: string, value: number) => void;
  lastAIChange: { type: 'knob' | 'fader', id: string } | null;
}

const AIControlGroup: React.FC<AIControlGroupProps> = ({ group, onControlChange, lastAIChange }) => (
    <div>
      <div className="flex items-baseline gap-4 mb-3">
        <h3 className="text-gray-100 text-lg">{group.title}</h3>
        {group.subControls.map(label => <span key={label} className="text-xs text-gray-400">{label}</span>)}
      </div>
      <div className="flex items-center justify-start gap-4">
        {group.controls.map(control => (
          <div key={control.label} className="flex flex-col items-center gap-2">
            <Knob 
              value={control.value} 
              onChange={(newValue) => onControlChange(control.label, newValue)} 
              isGlowing={lastAIChange?.type === 'knob' && lastAIChange.id === `${group.title}-${control.label}`}
            />
            <span className="text-xs text-gray-300">{control.label}</span>
          </div>
        ))}
      </div>
    </div>
);

interface AIMixerPanelProps {
  state: Record<string, ControlGroupState | AIControlGroupState>;
  onControlChange: (group: string, control: string, value: number) => void;
  lastAIChange: { type: 'knob' | 'fader', id: string } | null;
}

const AIMixerPanel: React.FC<AIMixerPanelProps> = ({ state, onControlChange, lastAIChange }) => {
  const { "Recently suggested": recentlySuggested, "MixxPort": mixxPort, Trunanis, Gisen, Compestion } = state;

  return (
    <div className="bg-[#12112A]/50 border border-white/10 rounded-lg p-6 backdrop-blur-sm flex flex-col gap-8 h-full">
      <h2 className="text-xl font-medium text-white">AI Mixer</h2>
      
      <ControlGroup 
        title={recentlySuggested.title}
        controls={recentlySuggested.controls}
        onControlChange={(label, value) => onControlChange(recentlySuggested.title, label, value)}
        lastAIChange={lastAIChange}
      />
      
      <ControlGroup 
        title={mixxPort.title}
        controls={mixxPort.controls}
        onControlChange={(label, value) => onControlChange(mixxPort.title, label, value)}
        lastAIChange={lastAIChange}
      />

      <div className="flex flex-col gap-4">
        {[Trunanis, Gisen, Compestion].map(group => (
           <AIControlGroup 
            key={group.title}
            group={group as AIControlGroupState}
            onControlChange={(label, value) => onControlChange(group.title, label, value)}
            lastAIChange={lastAIChange}
          />
        ))}
      </div>

    </div>
  );
};

export default AIMixerPanel;
