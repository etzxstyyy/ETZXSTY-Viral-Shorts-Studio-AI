import React from 'react';
import { Option } from '../types';

interface OptionButtonProps {
  option: Option;
  onClick: (name: string) => void;
}

const OptionButton: React.FC<OptionButtonProps> = ({ option, onClick }) => {
  return (
    <button
      onClick={() => onClick(option.name)}
      className="w-full text-left p-3 bg-gray-700/50 border border-gray-600 rounded-lg hover:bg-gray-700 transition-all duration-200 focus:outline-none focus:ring-2 focus:ring-indigo-500"
    >
      <div className="flex justify-between items-center">
        <div className="flex items-center gap-2">
            <span className="font-semibold text-indigo-300">{option.name}</span>
            {option.isRecommended && (
                <span className="text-xs font-bold px-2 py-0.5 bg-yellow-400 text-yellow-900 rounded-full">
                    Recommended
                </span>
            )}
        </div>
        <span className="text-sm font-mono px-2 py-1 bg-green-900/50 text-green-300 rounded">
          Virality: {option.viralityScore}%
        </span>
      </div>
      <p className="text-sm text-gray-400 mt-1">{option.reasoning}</p>
    </button>
  );
};

export default OptionButton;
