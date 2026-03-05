

import { FunctionDeclaration, Type } from '@google/genai';

export const mixerControls: FunctionDeclaration = {
  name: 'set_mixer_control',
  description: 'Sets the value of a specific knob control in the AI Mixer or MixxPort panels.',
  parameters: {
    type: Type.OBJECT,
    properties: {
      group: {
        type: Type.STRING,
        description: 'The name of the control group. For AI Mixer, can be "Recently suggested", "MixxPort", "Trunanis", "Gisen", or "Compestion". For MixxPort knobs, use "MixxPort Knobs".',
      },
      control: {
        type: Type.STRING,
        description: 'The name of the specific control knob, e.g., "Opensits", "Dynamics", "EQ", "Compression", "Width", "Delay", "Filter", "FX", "Fule".',
      },
      value: {
        type: Type.NUMBER,
        description: 'The value to set for the control, from 0 to 100.',
      },
    },
    required: ['group', 'control', 'value'],
  },
};

export const faderControls: FunctionDeclaration = {
    name: 'set_fader_control',
    description: 'Sets the value of a specific fader/slider in the MixxPort panel.',
    parameters: {
      type: Type.OBJECT,
      properties: {
        index: {
          type: Type.NUMBER,
          description: 'The zero-based index of the fader to adjust, from 0 to 7.',
        },
        value: {
          type: Type.NUMBER,
          description: 'The value to set for the fader, from 0 to 100.',
        },
      },
      required: ['index', 'value'],
    },
};

export const savePreset: FunctionDeclaration = {
    name: 'save_mixer_preset',
    description: 'Saves the current state of all mixer controls as a named preset.',
    parameters: {
        type: Type.OBJECT,
        properties: {
            name: {
                type: Type.STRING,
                description: 'The name to give the preset. Should be descriptive, e.g., "Vocal Warmth" or "Drum Bus".',
            },
        },
        required: ['name'],
    },
};

export const loadPreset: FunctionDeclaration = {
    name: 'load_mixer_preset',
    description: 'Loads a previously saved mixer preset by its name, restoring all control values.',
    parameters: {
        type: Type.OBJECT,
        properties: {
            name: {
                type: Type.STRING,
                description: 'The name of the preset to load.',
            },
        },
        required: ['name'],
    },
};

export const listPresets: FunctionDeclaration = {
    name: 'list_mixer_presets',
    description: 'Lists the names of all currently saved mixer presets.',
    parameters: {
        type: Type.OBJECT,
        properties: {},
    },
};
