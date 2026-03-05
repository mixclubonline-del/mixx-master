
import React, { useRef, useEffect, useCallback } from 'react';
import { PlayIcon, PauseIcon } from './Icons';

interface AudioPlayerProps {
  buffer: AudioBuffer | null;
  title: string;
  isPlaying: boolean;
  onTogglePlay: () => void;
  onProgress: (progress: number) => void;
}

const AudioPlayer: React.FC<AudioPlayerProps> = ({ buffer, title, isPlaying, onTogglePlay, onProgress }) => {
  const audioContextRef = useRef<AudioContext | null>(null);
  const sourceRef = useRef<AudioBufferSourceNode | null>(null);
  const animationFrameRef = useRef<number | null>(null);
  const playbackStartTimeRef = useRef(0);
  const startOffsetRef = useRef(0);

  const cleanup = useCallback(() => {
    if (sourceRef.current) {
      sourceRef.current.onended = null;
      try {
        // FIX: Using stop() for immediate stop is correct. stop(0) attempts to stop at time 0, not "now".
        sourceRef.current.stop();
      } catch (e) {
        // Can throw if context is already closed or has not been started. Ignore.
      }
      sourceRef.current = null;
    }
    if (animationFrameRef.current) {
      cancelAnimationFrame(animationFrameRef.current);
      animationFrameRef.current = null;
    }
    if (audioContextRef.current && audioContextRef.current.state !== 'closed') {
      audioContextRef.current.close().catch(() => {}); // Ignore errors on close
      audioContextRef.current = null;
    }
  }, []);

  useEffect(() => {
    return cleanup;
  }, [cleanup]);

  useEffect(() => {
    if (buffer && isPlaying) {
      cleanup();
      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      audioContextRef.current = new AudioContext();
      const ctx = audioContextRef.current;
      
      const source = ctx.createBufferSource();
      source.buffer = buffer;
      source.connect(ctx.destination);
      
      source.onended = () => {
        if (isPlaying) { // only toggle if it was supposed to be playing
          onTogglePlay();
          onProgress(1);
          startOffsetRef.current = 0;
        }
      };

      const offset = startOffsetRef.current % buffer.duration;
      source.start(0, offset);
      playbackStartTimeRef.current = ctx.currentTime - offset;
      sourceRef.current = source;

      const updateProgress = () => {
        if (ctx.state === 'running' && buffer) {
          const elapsedTime = ctx.currentTime - playbackStartTimeRef.current;
          const progress = Math.min(elapsedTime / buffer.duration, 1);
          onProgress(progress);
          if (progress < 1) {
            animationFrameRef.current = requestAnimationFrame(updateProgress);
          }
        }
      };
      animationFrameRef.current = requestAnimationFrame(updateProgress);

    } else {
        if (audioContextRef.current && playbackStartTimeRef.current > 0) {
            const elapsedTime = audioContextRef.current.currentTime - playbackStartTimeRef.current;
            if(buffer && elapsedTime < buffer.duration){
                startOffsetRef.current = elapsedTime;
            }
        }
        cleanup();
    }
  }, [buffer, isPlaying, cleanup, onProgress, onTogglePlay]);


  const formatTime = (seconds: number): string => {
    if (isNaN(seconds) || seconds < 0) return '0:00';
    const minutes = Math.floor(seconds / 60);
    const remainingSeconds = Math.floor(seconds % 60);
    return `${minutes}:${remainingSeconds.toString().padStart(2, '0')}`;
  };

  const duration = buffer ? buffer.duration : 0;

  return (
    <div className="flex items-center gap-3 bg-black/20 rounded-lg p-2 border border-white/10">
      <button 
        onClick={onTogglePlay} 
        disabled={!buffer}
        className="p-2 bg-gray-600/50 rounded-full text-white hover:bg-purple-600 disabled:opacity-50 disabled:cursor-not-allowed transition"
        aria-label={isPlaying ? 'Pause' : 'Play'}
      >
        {isPlaying ? <PauseIcon /> : <PlayIcon />}
      </button>
      <div className="flex-1 flex flex-col justify-center min-w-0">
        <p className="text-sm font-semibold text-gray-200 truncate">{title}</p>
        <p className="text-xs text-gray-400">Duration: {formatTime(duration)}</p>
      </div>
    </div>
  );
};

export default AudioPlayer;
