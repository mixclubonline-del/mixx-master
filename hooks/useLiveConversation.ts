

import { useState, useRef, useCallback } from 'react';
import { connectLive } from '../services/geminiService';
// FIX: The LiveSession type is not exported from the package.
import { LiveServerMessage, Blob } from '@google/genai';
import { Transcription } from '../types';

interface UseLiveConversationProps {
  onTranscriptionUpdate: (transcription: Transcription) => void;
  onModelResponse: (text: string) => void;
  onFunctionCall: (name: string, args: any) => { ok: boolean, data?: any, message?: string };
}

// --- Audio Decoding/Encoding Helpers ---
function encode(bytes: Uint8Array): string {
    let binary = '';
    const len = bytes.byteLength;
    for (let i = 0; i < len; i++) {
        binary += String.fromCharCode(bytes[i]);
    }
    return btoa(binary);
}

function decode(base64: string): Uint8Array {
    const binaryString = atob(base64);
    const len = binaryString.length;
    const bytes = new Uint8Array(len);
    for (let i = 0; i < len; i++) {
        bytes[i] = binaryString.charCodeAt(i);
    }
    return bytes;
}

async function decodeAudioData(
    data: Uint8Array,
    ctx: AudioContext,
    sampleRate: number,
    numChannels: number,
): Promise<AudioBuffer> {
    const dataInt16 = new Int16Array(data.buffer);
    const frameCount = dataInt16.length / numChannels;
    const buffer = ctx.createBuffer(numChannels, frameCount, sampleRate);
    for (let channel = 0; channel < numChannels; channel++) {
        const channelData = buffer.getChannelData(channel);
        for (let i = 0; i < frameCount; i++) {
            channelData[i] = dataInt16[i * numChannels + channel] / 32768.0;
        }
    }
    return buffer;
}


const useLiveConversation = ({ onTranscriptionUpdate, onModelResponse, onFunctionCall }: UseLiveConversationProps) => {
  const [isLive, setIsLive] = useState(false);
  // FIX: Use `any` for the session ref since LiveSession is not an exported type.
  const sessionRef = useRef<any | null>(null);
  const audioContextsRef = useRef<{ input: AudioContext | null, output: AudioContext | null }>({ input: null, output: null });
  const streamRef = useRef<MediaStream | null>(null);
  const processorRef = useRef<ScriptProcessorNode | null>(null);

  const currentTranscription = useRef<Transcription>({ user: '', model: '' });
  let nextStartTime = 0;
  
  const handleMessage = async (message: LiveServerMessage) => {
    // Handle function calls
    if (message.toolCall) {
        for (const call of message.toolCall.functionCalls) {
            const result = onFunctionCall(call.name, call.args);
            sessionRef.current?.sendToolResponse({
                functionResponses: {
                    id: call.id,
                    name: call.name,
                    response: result, // result can be {ok, message, data}
                }
            })
        }
    }

    // Handle transcription
    if (message.serverContent?.inputTranscription) {
      currentTranscription.current.user += message.serverContent.inputTranscription.text;
    }
    if (message.serverContent?.outputTranscription) {
      currentTranscription.current.model += message.serverContent.outputTranscription.text;
    }

    if (message.serverContent?.turnComplete) {
        if(currentTranscription.current.model.trim()){
            onModelResponse(currentTranscription.current.model);
        }
        currentTranscription.current = { user: '', model: '' };
    } else {
        onTranscriptionUpdate({ ...currentTranscription.current });
    }

    // Handle audio playback
    const audioData = message.serverContent?.modelTurn?.parts[0]?.inlineData?.data;
    if (audioData) {
        const outputCtx = audioContextsRef.current.output;
        if (!outputCtx) return;

        nextStartTime = Math.max(nextStartTime, outputCtx.currentTime);
        const audioBuffer = await decodeAudioData(decode(audioData), outputCtx, 24000, 1);
        const source = outputCtx.createBufferSource();
        source.buffer = audioBuffer;
        source.connect(outputCtx.destination);
        source.start(nextStartTime);
        nextStartTime += audioBuffer.duration;
    }
  };

  // FIX: Moved stop before start to avoid "used before declaration" error.
  const stop = useCallback(async () => {
    if (!isLive && !sessionRef.current) return;
    setIsLive(false);
    
    sessionRef.current?.close();
    sessionRef.current = null;

    streamRef.current?.getTracks().forEach(track => track.stop());
    streamRef.current = null;

    processorRef.current?.disconnect();
    processorRef.current = null;

    if (audioContextsRef.current.input?.state !== 'closed') {
        await audioContextsRef.current.input?.close();
    }
    if (audioContextsRef.current.output?.state !== 'closed') {
        await audioContextsRef.current.output?.close();
    }
    audioContextsRef.current = { input: null, output: null };

  }, [isLive]);

  const start = useCallback(async () => {
    if (isLive) return;
    setIsLive(true);
    currentTranscription.current = {user: '', model: ''};
    onTranscriptionUpdate({user: '', model: ''});

    try {
      const stream = await navigator.mediaDevices.getUserMedia({ audio: true });
      streamRef.current = stream;

      const AudioContext = window.AudioContext || (window as any).webkitAudioContext;
      const inputCtx = new AudioContext({ sampleRate: 16000 });
      const outputCtx = new AudioContext({ sampleRate: 24000 });
      audioContextsRef.current = { input: inputCtx, output: outputCtx };
      
      const sessionPromise = connectLive({
          onopen: () => console.log('Live session opened.'),
          onmessage: handleMessage,
          onerror: (e: ErrorEvent) => console.error('Live session error:', e),
          onclose: () => {
            console.log('Live session closed.');
            stop(); // Ensure cleanup happens on close
          },
      });

      sessionPromise.then(session => sessionRef.current = session);
      
      const source = inputCtx.createMediaStreamSource(stream);
      const processor = inputCtx.createScriptProcessor(4096, 1, 1);
      processorRef.current = processor;

      processor.onaudioprocess = (e) => {
        const inputData = e.inputBuffer.getChannelData(0);
        const l = inputData.length;
        const int16 = new Int16Array(l);
        for (let i = 0; i < l; i++) {
          int16[i] = inputData[i] * 32768;
        }
        const pcmBlob: Blob = {
            data: encode(new Uint8Array(int16.buffer)),
            mimeType: 'audio/pcm;rate=16000',
        };

        sessionPromise.then(session => {
            session.sendRealtimeInput({ media: pcmBlob });
        });
      };

      source.connect(processor);
      processor.connect(inputCtx.destination);

    } catch (err) {
      console.error('Failed to start live conversation:', err);
      setIsLive(false);
    }
  }, [isLive, onModelResponse, onTranscriptionUpdate, onFunctionCall, stop]);

  return { isLive, start, stop };
};

export default useLiveConversation;