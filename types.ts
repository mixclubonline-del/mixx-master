

import { FunctionCall } from '@google/genai';

export interface Message {
  id: string;
  role: 'user' | 'model' | 'system' | 'tool';
  text: string;
  toolCalls?: FunctionCall[];
}

export interface Transcription {
  user: string;
  model: string;
}

export interface KnobValue {
    label: string;
    value: number;
}

export interface ControlGroupState {
    title: string;
    controls: KnobValue[];
}

export interface AIControlGroupState {
    title: string;
    subControls: string[];
    controls: KnobValue[];
}

export interface MixxPortState {
    knobs: KnobValue[];
    sliders: number[];
}

export interface Preset {
    aiMixerState: Record<string, ControlGroupState | AIControlGroupState>;
    mixxPortState: MixxPortState;
}

export interface Presets {
    [name: string]: Preset;
}
