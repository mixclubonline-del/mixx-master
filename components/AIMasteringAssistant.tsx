

import React, { useState, useRef, useCallback } from 'react';
import LoadingSpinner from './shared/LoadingSpinner';
import RadioButton from './shared/RadioButton';
import { DownloadIcon, SlidersIcon, UploadIcon, BrainCircuitIcon } from './shared/Icons';
import { VelvetProcessor, VelvetProcessorOptions } from '../services/VelvetProcessor';
import { MASTERING_PROFILES, MasteringProfile } from '../services/sonic-architecture';
import { extractWaveformData } from '../services/waveformUtils';
import { analyzeAudio } from '../services/geminiService';
import AudioPlayer from './shared/AudioPlayer';
import MiniWaveformVisualizer from './shared/MiniWaveformVisualizer';

interface AIMasteringAssistantProps {
  audioContext: AudioContext | null;
  onWaveformDataExtracted: (data: number[]) => void;
  onProgressUpdate: (progress: number) => void;
}

type MasteringProfileKey = 'streaming' | 'club' | 'custom';
type ActivePlayer = 'original' | 'mastered';

// Helper to convert Blob to Base64
const blobToBase64 = (blob: Blob): Promise<string> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onloadend = () => {
      if (typeof reader.result === 'string') {
        resolve(reader.result.split(',')[1]);
      } else {
        reject(new Error('Failed to read blob'));
      }
    };
    reader.onerror = reject;
    reader.readAsDataURL(blob);
  });
};

// Helper to slice AudioBuffer
const sliceAudioBuffer = (buffer: AudioBuffer, duration: number, ctx: AudioContext): AudioBuffer => {
    const channels = buffer.numberOfChannels;
    const rate = buffer.sampleRate;
    const length = Math.min(buffer.length, Math.floor(rate * duration));
    const newBuffer = ctx.createBuffer(channels, length, rate);

    for (let i = 0; i < channels; i++) {
        const channelData = buffer.getChannelData(i);
        newBuffer.copyToChannel(channelData.subarray(0, length), i);
    }
    return newBuffer;
}


const AIMasteringAssistant: React.FC<AIMasteringAssistantProps> = ({ audioContext, onWaveformDataExtracted, onProgressUpdate }) => {
  const [audioFile, setAudioFile] = useState<File | null>(null);
  const [originalAudioBuffer, setOriginalAudioBuffer] = useState<AudioBuffer | null>(null);
  const [masteredAudioBuffer, setMasteredAudioBuffer] = useState<AudioBuffer | null>(null);
  const [masteredBlob, setMasteredBlob] = useState<Blob | null>(null);
  const [selectedProfileKey, setSelectedProfileKey] = useState<MasteringProfileKey>('streaming');
  const [customLufsTarget, setCustomLufsTarget] = useState<number>(-14);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [analysisResult, setAnalysisResult] = useState<string | null>(null);
  const [processingMessage, setProcessingMessage] = useState<string>('');
  const [error, setError] = useState<string | null>(null);
  const [activePlayer, setActivePlayer] = useState<ActivePlayer | null>(null);
  const [originalWaveformData, setOriginalWaveformData] = useState<number[] | null>(null);
  const [masteredWaveformData, setMasteredWaveformData] = useState<number[] | null>(null);
  const [progress, setProgress] = useState({ original: 0, mastered: 0 });
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFileUpload = useCallback(async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (file && audioContext) {
      setAudioFile(file);
      setMasteredBlob(null);
      setMasteredAudioBuffer(null);
      setMasteredWaveformData(null);
      setAnalysisResult(null);
      setError(null);
      setProcessingMessage('Decoding audio...');
      setIsProcessing(true);
      setActivePlayer(null);
      setProgress({ original: 0, mastered: 0 });

      try {
        const arrayBuffer = await file.arrayBuffer();
        const decodedBuffer = await audioContext.decodeAudioData(arrayBuffer);
        setOriginalAudioBuffer(decodedBuffer);
        
        const mainWaveformData = extractWaveformData(decodedBuffer, 600);
        onWaveformDataExtracted(mainWaveformData);
        
        const miniWaveformData = extractWaveformData(decodedBuffer, 200);
        setOriginalWaveformData(miniWaveformData);

      } catch (err: any) {
        console.error("Error decoding audio file:", err);
        setError(`Failed to decode audio: ${err.message || 'Unknown error'}`);
        setOriginalAudioBuffer(null);
        onWaveformDataExtracted([]);
        setOriginalWaveformData(null);
      } finally {
        setIsProcessing(false);
        setProcessingMessage('');
        if (e.target) e.target.value = '';
      }
    }
  }, [audioContext, onWaveformDataExtracted]);

  const handleAnalyzeAudio = useCallback(async () => {
    if (!originalAudioBuffer || !audioContext) return;
    
    setIsAnalyzing(true);
    setAnalysisResult(null);
    setError(null);

    try {
        // 1. Slice first 45 seconds to keep payload manageable but representative
        const sliceDuration = 45; 
        const slicedBuffer = sliceAudioBuffer(originalAudioBuffer, sliceDuration, audioContext);
        
        // 2. Export to WAV using VelvetProcessor utility
        const processor = new VelvetProcessor(audioContext);
        const wavBlob = processor.exportWAV(slicedBuffer);
        
        // 3. Convert to Base64
        const base64Audio = await blobToBase64(wavBlob);
        
        // 4. Send to Gemini
        const result = await analyzeAudio(base64Audio, 'audio/wav');
        setAnalysisResult(result);
    } catch (err: any) {
        console.error("Analysis failed:", err);
        setError(`Analysis failed: ${err.message || 'Unknown error'}`);
    } finally {
        setIsAnalyzing(false);
    }
  }, [originalAudioBuffer, audioContext]);

  const handleMasterAudio = useCallback(async (e: React.FormEvent) => {
    e.preventDefault();
    if (!originalAudioBuffer || !audioContext) {
      setError("Please upload an audio file first.");
      return;
    }

    setIsProcessing(true);
    setProcessingMessage('Applying Velvet Mastering...');
    setError(null);
    setMasteredBlob(null);
    setMasteredAudioBuffer(null);
    setMasteredWaveformData(null);
    setActivePlayer(null);
    setProgress(p => ({ ...p, mastered: 0 }));


    try {
      const velvetProcessor = new VelvetProcessor(audioContext);
      let profile: MasteringProfile;
      let targetLufs = customLufsTarget;

      if (selectedProfileKey === 'streaming') {
        profile = MASTERING_PROFILES.streaming;
        targetLufs = profile.targetLUFS;
      } else if (selectedProfileKey === 'club') {
        profile = MASTERING_PROFILES.club;
        targetLufs = profile.targetLUFS;
      } else {
        profile = {
          ...MASTERING_PROFILES.streaming,
          name: 'Custom Mastering',
          targetLUFS: customLufsTarget,
        };
      }

      const options: VelvetProcessorOptions = {
        profile: profile,
        targetLUFS: targetLufs,
        applyLimiter: true,
      };

      const processedBuffer = await velvetProcessor.processAudioBuffer(originalAudioBuffer, options);
      setMasteredAudioBuffer(processedBuffer);
      
      const miniWaveformData = extractWaveformData(processedBuffer, 200);
      setMasteredWaveformData(miniWaveformData);

      const blob = velvetProcessor.exportWAV(processedBuffer);
      setMasteredBlob(blob);
      setProcessingMessage('Mastering complete!');
    } catch (err: any) {
      console.error("Error during AI mastering:", err);
      setError(`Mastering failed: ${err.message || 'Unknown error'}`);
    } finally {
      setIsProcessing(false);
    }
  }, [originalAudioBuffer, audioContext, selectedProfileKey, customLufsTarget]);

  const downloadMasteredAudio = useCallback(() => {
    if (masteredBlob && audioFile) {
      const url = URL.createObjectURL(masteredBlob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${audioFile.name.replace(/\.[^/.]+$/, "")}_mastered.wav`;
      a.click();
      URL.revokeObjectURL(url);
    }
  }, [masteredBlob, audioFile]);

  const handleTogglePlay = (which: ActivePlayer) => {
    const newActivePlayer = activePlayer === which ? null : which;

    // If switching away from a player, reset its local progress visualizer
    if (activePlayer && activePlayer !== which) {
        if (activePlayer === 'original') {
            setProgress(s => ({ ...s, original: 0 }));
        } else { // activePlayer === 'mastered'
            setProgress(s => ({ ...s, mastered: 0 }));
        }
    }

    setActivePlayer(newActivePlayer);
    
    // If all players are being paused, reset the main waveform's progress
    if (!newActivePlayer) {
      onProgressUpdate(0);
    }
  };
  
  const RangeSlider = () => (
    <div className="flex items-center gap-4">
        <span className="text-xs text-gray-400">-20 dB</span>
        <input
            type="range"
            id="lufsTarget"
            min="-20"
            max="-6"
            step="0.1"
            value={customLufsTarget}
            onChange={(e) => setCustomLufsTarget(parseFloat(e.target.value))}
            className="w-full h-1.5 rounded-full appearance-none cursor-pointer bg-black/30 thumb:appearance-none thumb:w-4 thumb:h-4 thumb:rounded-full thumb:bg-purple-500"
            style={{
                background: `linear-gradient(to right, #8A2BE2 0%, #ff00e5 ${((customLufsTarget + 20) / 14) * 100}%, #1a1a1a ${((customLufsTarget + 20) / 14) * 100}%)`
            }}
            disabled={isProcessing}
        />
        <span className="text-xs text-gray-400">-6 dB</span>
    </div>
  );

  return (
    <div className="bg-[#12112A]/50 border border-white/10 rounded-lg p-6 backdrop-blur-sm flex flex-col gap-6">
        <div className="flex justify-between items-center">
             <h2 className="text-xl font-medium text-white">AI Mastering Assistant</h2>
             <SlidersIcon className="w-6 h-6 text-purple-400" />
        </div>
      
        <div className="space-y-4">
            <button
                onClick={() => fileInputRef.current?.click()}
                className={`w-full flex items-center justify-center gap-3 px-4 py-3 rounded-lg border border-dashed hover:border-purple-500 transition-colors disabled:opacity-50 disabled:cursor-not-allowed ${audioFile ? 'border-purple-600' : 'border-gray-600'}`}
                disabled={isProcessing || isAnalyzing}
            >
                <UploadIcon />
                <span className="truncate text-sm">{audioFile ? audioFile.name : 'Select Audio File'}</span>
            </button>
             <input
                type="file"
                ref={fileInputRef}
                accept="audio/wav, audio/mpeg, audio/flac, audio/aiff"
                onChange={handleFileUpload}
                className="hidden"
                disabled={isProcessing || isAnalyzing}
            />
        </div>

        {audioFile && !analysisResult && (
             <button
                onClick={handleAnalyzeAudio}
                disabled={isAnalyzing || isProcessing}
                className="w-full px-4 py-2 bg-gray-800 hover:bg-gray-700 text-cyan-300 text-sm rounded-lg border border-cyan-500/30 hover:border-cyan-400 transition-all flex items-center justify-center gap-2 disabled:opacity-50"
             >
                 {isAnalyzing ? <LoadingSpinner message="Analyzing audio spectrum..." /> : (
                     <>
                        <BrainCircuitIcon active={true} />
                        Analyze Sonic Profile
                     </>
                 )}
             </button>
        )}

        {analysisResult && (
            <div className="bg-black/40 border border-purple-500/30 rounded-lg p-4 text-sm text-gray-300">
                <div className="flex items-center gap-2 mb-2 text-purple-400 font-semibold">
                    <BrainCircuitIcon active={true} />
                    <span>Sonic Analysis</span>
                </div>
                <div className="whitespace-pre-line leading-relaxed">
                    {analysisResult}
                </div>
            </div>
        )}

        <div>
            <label className="block text-sm font-medium text-gray-400 mb-2">Mastering Profile</label>
            <div className="flex flex-col sm:flex-row gap-3">
                <RadioButton label="Streaming" value="streaming" checked={selectedProfileKey === 'streaming'} onChange={(val) => setSelectedProfileKey(val as MasteringProfileKey)} name="masteringProfile" disabled={isProcessing || isAnalyzing} />
                <RadioButton label="Club" value="club" checked={selectedProfileKey === 'club'} onChange={(val) => setSelectedProfileKey(val as MasteringProfileKey)} name="masteringProfile" disabled={isProcessing || isAnalyzing} />
                <RadioButton label="Custom LUFS" value="custom" checked={selectedProfileKey === 'custom'} onChange={(val) => setSelectedProfileKey(val as MasteringProfileKey)} name="masteringProfile" disabled={isProcessing || isAnalyzing} />
            </div>
        </div>

        {selectedProfileKey === 'custom' && (
          <div>
            <label htmlFor="lufsTarget" className="block text-sm font-medium text-gray-400 mb-2">
              LUFS Target: <span className="text-white font-semibold">{customLufsTarget.toFixed(1)} dB</span>
            </label>
            <RangeSlider/>
          </div>
        )}

        <button
          onClick={handleMasterAudio}
          className="w-full px-6 py-3 bg-gradient-to-r from-[#ff00e5] to-[#8A2BE2] text-white rounded-lg font-semibold hover:opacity-90 transition-opacity flex items-center justify-center gap-3 disabled:opacity-50 disabled:cursor-not-allowed"
          disabled={!originalAudioBuffer || isProcessing || isAnalyzing}
        >
          {isProcessing ? (
            <LoadingSpinner message={processingMessage} />
          ) : (
            'Start AI Mastering'
          )}
        </button>

      <div className="flex-grow flex flex-col items-center justify-center bg-black/20 rounded-lg p-3 min-h-[100px] space-y-4">
        {error && <div className="text-red-400 text-center text-sm p-4">{error}</div>}
        
        {!error && originalAudioBuffer && (
            <div className="w-full space-y-2">
                <MiniWaveformVisualizer data={originalWaveformData} progress={progress.original} />
                <AudioPlayer 
                    title="Before"
                    buffer={originalAudioBuffer}
                    isPlaying={activePlayer === 'original'}
                    onTogglePlay={() => handleTogglePlay('original')}
                    onProgress={(p) => {
                        setProgress(s => ({ ...s, original: p }));
                        if (activePlayer === 'original') onProgressUpdate(p);
                    }}
                />
            </div>
        )}

        {!error && (isProcessing || masteredAudioBuffer) && (
            <div className="w-full space-y-2">
                 <MiniWaveformVisualizer 
                    data={isProcessing ? originalWaveformData : masteredWaveformData}
                    progress={progress.mastered}
                    isProcessing={isProcessing}
                />
                <AudioPlayer 
                    title="After"
                    buffer={masteredAudioBuffer}
                    isPlaying={activePlayer === 'mastered'}
                    onTogglePlay={() => handleTogglePlay('mastered')}
                    onProgress={(p) => {
                        setProgress(s => ({ ...s, mastered: p }));
                        if (activePlayer === 'mastered') onProgressUpdate(p);
                    }}
                />
            </div>
        )}

        {masteredBlob && !isProcessing && !error && (
          <div className="w-full flex justify-end">
            <button
              onClick={downloadMasteredAudio}
              className="px-4 py-2 bg-cyan-600 text-white rounded-lg font-semibold hover:bg-cyan-500 transition-colors flex items-center gap-2 text-sm"
            >
              <DownloadIcon />
              <span>Download Master</span>
            </button>
          </div>
        )}

        {!isProcessing && !originalAudioBuffer && !error && (
             <p className="text-gray-500 text-sm text-center">Upload an audio file to begin.</p>
        )}
      </div>
    </div>
  );
};

export default AIMasteringAssistant;