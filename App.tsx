

import React, { useState, useRef, useEffect } from 'react';
import Header from './components/Header';
import Waveform from './components/Waveform';
import AIMixerPanel from './components/AIMixerPanel';
import MixxPortPanel from './components/MixxPortPanel';
import AIAssistantPanel from './components/AIAssistantPanel';
import AIMasteringAssistant from './components/AIMasteringAssistant';
import PresetPanel from './components/PresetPanel';
import { AIControlGroupState, ControlGroupState, MixxPortState, Presets } from './types';


const App: React.FC = () => {
  // Mixer State
  const initialAiMixerState: Record<string, ControlGroupState | AIControlGroupState> = {
    "Recently suggested": { 
      title: 'Recently suggested', 
      controls: [
        { label: 'Opensits', value: 60 },
        { label: 'Dynamics', value: 45 },
        { label: 'EQ', value: 75 },
      ]
    },
    "MixxPort": { 
      title: 'MixxPort', 
      controls: [
        { label: 'Compression', value: 30 },
        { label: 'Width', value: 80 },
        { label: 'Delay', value: 25 },
      ]
    },
    "Trunanis": {
        title: "Trunanis",
        subControls: ['Mix', 'Space'],
        controls: [
          { label: 'Delay', value: 50 },
          { label: 'FX', value: 20 },
          { label: 'Fule', value: 90 },
        ]
    },
     "Gisen": {
        title: "Gisen",
        subControls: ['Mix', 'Space'],
        controls: [
          { label: 'Delay', value: 35 },
          { label: 'FX', value: 60 },
          { label: 'Fule', value: 40 },
        ]
    },
     "Compestion": {
        title: "Compestion",
        subControls: ['Mix', 'Space'],
        controls: [
          { label: 'Delay', value: 80 },
          { label: 'FX', value: 15 },
          { label: 'Fule', value: 55 },
        ]
    }
  };

  const initialMixxPortState: MixxPortState = {
    knobs: [
      { label: 'Width', value: 30 },
      { label: 'Delay', value: 70 },
      { label: 'Filter', value: 50 },
    ],
    sliders: [60, 45, 70, 50, 80, 55, 75, 65],
  };

  const [aiMixerState, setAiMixerState] = useState(initialAiMixerState);
  const [mixxPortState, setMixxPortState] = useState(initialMixxPortState);
  const [waveformData, setWaveformData] = useState<number[] | null>(null);
  const [playbackProgress, setPlaybackProgress] = useState(0);
  const [presets, setPresets] = useState<Presets>({});
  const [lastAIChange, setLastAIChange] = useState<{ type: 'knob' | 'fader', id: string } | null>(null);

  const audioContextRef = useRef<AudioContext | null>(null);

  useEffect(() => {
     if (!audioContextRef.current) {
        const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
        if (AudioContext) {
            audioContextRef.current = new AudioContext();
        }
     }
  }, []);

  const triggerAIChangeFeedback = (type: 'knob' | 'fader', id: string) => {
    setLastAIChange({ type, id });
    setTimeout(() => setLastAIChange(null), 1500);
  }

  const handleControlChange = (group: string, control: string, value: number, fromAI: boolean = false) => {
    if (group === "MixxPort Knobs") {
        setMixxPortState(prev => ({
            ...prev,
            knobs: prev.knobs.map(k => k.label === control ? { ...k, value } : k)
        }));
        if (fromAI) triggerAIChangeFeedback('knob', `MixxPort Knobs-${control}`);
        return;
    }

    setAiMixerState(prev => {
      const groupState = prev[group];
      if (!groupState) return prev;
      return {
        ...prev,
        [group]: {
          ...groupState,
          controls: groupState.controls.map(c => c.label === control ? { ...c, value } : c)
        }
      };
    });
    if (fromAI) triggerAIChangeFeedback('knob', `${group}-${control}`);
  };

  const handleFaderChange = (index: number, value: number, fromAI: boolean = false) => {
    setMixxPortState(prev => ({
        ...prev,
        sliders: prev.sliders.map((s, i) => i === index ? value : s)
    }));
    if (fromAI) triggerAIChangeFeedback('fader', `fader-${index}`);
  };

  const handleSavePreset = (name: string): { ok: boolean, message: string } => {
    if (presets[name]) {
        return { ok: false, message: `A preset named '${name}' already exists. Please choose a different name.`};
    }
    setPresets(prev => ({
        ...prev,
        [name]: {
            aiMixerState,
            mixxPortState
        }
    }));
    return { ok: true, message: `Preset '${name}' saved successfully.` };
  }

  const handleLoadPreset = (name: string): { ok: boolean, message: string } => {
    const preset = presets[name];
    if (!preset) {
        return { ok: false, message: `Preset '${name}' not found.` };
    }
    setAiMixerState(preset.aiMixerState);
    setMixxPortState(preset.mixxPortState);
    return { ok: true, message: `Preset '${name}' loaded.` };
  }

  const handleDeletePreset = (name: string) => {
    setPresets(prev => {
        const newPresets = { ...prev };
        delete newPresets[name];
        return newPresets;
    });
  }

  const handleAIFunctionCall = (name: string, args: any): { ok: boolean, data?: any, message?: string } => {
    console.log("Executing function call:", name, args);
    try {
        switch(name) {
            case 'set_mixer_control':
                handleControlChange(args.group, args.control, args.value, true);
                return { ok: true };
            case 'set_fader_control':
                handleFaderChange(args.index, args.value, true);
                return { ok: true };
            case 'save_mixer_preset':
                return handleSavePreset(args.name);
            case 'load_mixer_preset':
                return handleLoadPreset(args.name);
            case 'list_mixer_presets':
                return { ok: true, data: Object.keys(presets) };
            default:
                console.warn("Unknown function call:", name);
                return { ok: false, message: `Unknown function: ${name}` };
        }
    } catch (e) {
        console.error("Error executing function call:", e);
        return { ok: false, message: `Error executing ${name}.` };
    }
  };

  const handleWaveformDataExtracted = (data: number[]) => {
    setWaveformData(data);
    setPlaybackProgress(0);
  };

  const handleProgressUpdate = (progress: number) => {
    setPlaybackProgress(progress);
  };

  return (
    <div className="bg-[#0c0b21] text-gray-300 min-h-screen font-sans p-4 lg:p-8">
      <div className="max-w-screen-2xl mx-auto">
        <Header />
        <main className="mt-6">
          <Waveform data={waveformData} progress={playbackProgress} />
          <div className="mt-6 grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 flex flex-col gap-6">
                <AIMasteringAssistant 
                  audioContext={audioContextRef.current}
                  onWaveformDataExtracted={handleWaveformDataExtracted}
                  onProgressUpdate={handleProgressUpdate}
                />
                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                    <div className="flex flex-col gap-6">
                        <AIMixerPanel 
                            state={aiMixerState} 
                            onControlChange={handleControlChange} 
                            lastAIChange={lastAIChange}
                        />
                        <PresetPanel
                            presets={presets}
                            onLoad={handleLoadPreset}
                            onDelete={handleDeletePreset}
                        />
                    </div>
                    <MixxPortPanel
                        state={mixxPortState}
                        onKnobChange={(label, value) => handleControlChange("MixxPort Knobs", label, value)}
                        onFaderChange={handleFaderChange}
                        lastAIChange={lastAIChange}
                    />
                </div>
            </div>
            <div className="lg:col-span-1">
              <AIAssistantPanel onFunctionCall={handleAIFunctionCall}/>
            </div>
          </div>
        </main>
        <footer className="text-center text-xs text-gray-500 mt-8">
          MixxClub Studio – Overlay Reference v1
        </footer>
      </div>
    </div>
  );
};

export default App;
