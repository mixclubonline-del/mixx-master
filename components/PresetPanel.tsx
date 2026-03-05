

import React from 'react';
import { Presets } from '../types';
import { TrashIcon, PlayIcon } from './shared/Icons';

interface PresetPanelProps {
  presets: Presets;
  onLoad: (name: string) => void;
  onDelete: (name: string) => void;
}

const PresetPanel: React.FC<PresetPanelProps> = ({ presets, onLoad, onDelete }) => {
  const presetNames = Object.keys(presets);

  return (
    <div className="bg-[#12112A]/50 border border-white/10 rounded-lg p-6 backdrop-blur-sm h-full flex flex-col">
      <h2 className="text-xl font-medium text-white mb-4">Presets</h2>
      <div className="flex-grow overflow-y-auto -mr-3 pr-3 space-y-2">
        {presetNames.length === 0 ? (
          <div className="h-full flex items-center justify-center text-center">
            <p className="text-sm text-gray-500">
              No presets saved yet. <br />
              Ask the AI to "save preset..."
            </p>
          </div>
        ) : (
          presetNames.map(name => (
            <div key={name} className="flex items-center justify-between bg-black/20 p-3 rounded-lg group">
              <span className="text-gray-300 font-medium">{name}</span>
              <div className="flex items-center gap-2">
                <button 
                  onClick={() => onLoad(name)} 
                  title={`Load ${name}`}
                  className="p-1.5 text-gray-400 bg-gray-700/50 rounded-md opacity-0 group-hover:opacity-100 hover:bg-green-600 hover:text-white transition-all"
                >
                  <PlayIcon />
                </button>
                <button 
                  onClick={() => onDelete(name)} 
                  title={`Delete ${name}`}
                  className="p-1.5 text-gray-400 bg-gray-700/50 rounded-md opacity-0 group-hover:opacity-100 hover:bg-red-600 hover:text-white transition-all"
                >
                  <TrashIcon className="w-6 h-6" />
                </button>
              </div>
            </div>
          ))
        )}
      </div>
    </div>
  );
};

export default PresetPanel;
