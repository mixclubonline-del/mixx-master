
import React from 'react';

interface RadioButtonProps {
  label: string;
  value: string;
  checked: boolean;
  onChange: (value: string) => void;
  name: string;
  disabled?: boolean;
}

const RadioButton: React.FC<RadioButtonProps> = ({ label, value, checked, onChange, name, disabled }) => {
  return (
    <label className={`flex-1 flex items-center gap-3 px-4 py-2 rounded-lg border transition-colors cursor-pointer ${
      disabled ? 'opacity-50 cursor-not-allowed' : 'hover:border-purple-500'
    } ${
      checked ? 'bg-purple-600/30 border-purple-500' : 'bg-black/20 border-white/10'
    }`}>
      <div className="relative flex items-center justify-center w-5 h-5">
        <input
          type="radio"
          value={value}
          checked={checked}
          onChange={() => onChange(value)}
          name={name}
          disabled={disabled}
          className="opacity-0 w-full h-full absolute"
        />
        <span className={`w-4 h-4 rounded-full border-2 transition-colors ${
          checked ? 'border-purple-400' : 'border-gray-500'
        }`}></span>
        {checked && <span className="absolute w-2 h-2 rounded-full bg-gradient-to-br from-cyan-300 to-purple-400"></span>}
      </div>
      <span className={`text-sm ${checked ? 'text-white' : 'text-gray-300'}`}>{label}</span>
    </label>
  );
};

export default RadioButton;
