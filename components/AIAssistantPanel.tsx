

import React, { useState, useRef, useEffect } from 'react';
import { Message, Transcription } from '../types';
import { sendMessage, sendToolResult, getComplexResponse } from '../services/geminiService';
import useLiveConversation from '../hooks/useLiveConversation';
import { SendIcon, MicIcon, SquareIcon, BrainCircuitIcon } from './shared/Icons';
import { Part } from '@google/genai';

interface AIAssistantPanelProps {
    onFunctionCall: (name: string, args: any) => { ok: boolean, data?: any, message?: string };
}

const AIAssistantPanel: React.FC<AIAssistantPanelProps> = ({ onFunctionCall }) => {
  const [messages, setMessages] = useState<Message[]>([]);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isThinkingMode, setIsThinkingMode] = useState(false);
  const [transcription, setTranscription] = useState<Transcription>({ user: '', model: '' });

  const chatEndRef = useRef<HTMLDivElement>(null);

  const { isLive, start, stop } = useLiveConversation({
    onTranscriptionUpdate: setTranscription,
    onModelResponse: (text) => {
        setMessages(prev => [...prev, { id: Date.now().toString(), role: 'model', text }]);
    },
    onFunctionCall,
  });

  useEffect(() => {
    chatEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, transcription]);

  const handleSend = async () => {
    if (!input.trim() || isLoading) return;

    const userMessage: Message = { id: Date.now().toString(), role: 'user', text: input };
    setMessages(prev => [...prev, userMessage]);
    setInput('');
    setIsLoading(true);

    try {
      if (isThinkingMode) {
          const responseText = await getComplexResponse(input);
          const modelMessage: Message = { id: (Date.now() + 1).toString(), role: 'model', text: responseText };
          setMessages(prev => [...prev, modelMessage]);
      } else {
        let response = await sendMessage(input);
        
        const functionCalls = response.functionCalls;
        if (functionCalls && functionCalls.length > 0) {
            setMessages(prev => [...prev, { id: Date.now().toString(), role: 'system', text: 'Performing actions...' }]);
            
            const toolResults: Part[] = [];
            for (const call of functionCalls) {
                const result = onFunctionCall(call.name, call.args);
                toolResults.push({
                    functionResponse: {
                        name: call.name,
                        response: result,
                    }
                });
            }

            response = await sendToolResult(toolResults);
        }
        
        const modelMessage: Message = { id: (Date.now() + 1).toString(), role: 'model', text: response.text };
        setMessages(prev => [...prev, modelMessage]);
      }
    } catch (error) {
      console.error("Failed to get response:", error);
      const errorMessage: Message = { id: (Date.now() + 1).toString(), role: 'system', text: "Sorry, I couldn't get a response." };
      setMessages(prev => [...prev, errorMessage]);
    } finally {
      setIsLoading(false);
    }
  };

  const toggleLive = () => {
    if (isLive) {
      stop();
    } else {
      start();
      setMessages([]); // Clear chat for new conversation
      setTranscription({ user: '', model: ''});
    }
  };

  return (
    <div className="bg-[#12112A]/50 border border-white/10 rounded-lg p-6 backdrop-blur-sm h-full flex flex-col">
      <h2 className="text-xl font-medium text-white">AI Assistant</h2>
      <div className="text-center my-4">
        <div className="inline-block w-20 h-20 bg-gradient-to-br from-[#00f2ea]/20 to-[#ff00e5]/20 rounded-full p-1">
            <div className="w-full h-full bg-[#0c0b21] rounded-full flex items-center justify-center">
                 <div className={`w-12 h-12 bg-gradient-to-br from-[#00f2ea] to-[#ff00e5] rounded-full ${isLoading || isLive ? 'animate-pulse' : ''}`}></div>
            </div>
        </div>
        <h3 className="text-2xl font-bold mt-3 bg-gradient-to-r from-cyan-300 to-purple-400 bg-clip-text text-transparent">PrimeBot 4.0</h3>
        <p className="text-sm text-gray-400">How can I assist you today?</p>
      </div>

      <div className="flex-grow bg-black/20 rounded-lg p-3 overflow-y-auto min-h-[200px] flex flex-col">
        {messages.map(msg => (
          <div key={msg.id} className={`my-1 flex ${msg.role === 'user' ? 'justify-end' : msg.role === 'system' ? 'justify-center' : 'justify-start'}`}>
            <p className={`max-w-[80%] py-2 px-3 rounded-lg text-sm ${
              msg.role === 'user' ? 'bg-purple-600 text-white' : 
              msg.role === 'model' ? 'bg-gray-700 text-gray-200' : 
              msg.role === 'system' ? 'bg-gray-800 text-gray-400 italic' :
              'bg-red-800 text-white text-center w-full'}`
            }>
              {msg.text}
            </p>
          </div>
        ))}
        {isLive && (
            <div className="text-sm text-gray-400 mt-auto">
                {transcription.user && <p>You: <span className="text-gray-200">{transcription.user}</span></p>}
                {transcription.model && <p>Bot: <span className="text-cyan-300">{transcription.model}</span></p>}
                {!transcription.user && !transcription.model && <p className="text-center animate-pulse">Listening...</p>}
            </div>
        )}
        <div ref={chatEndRef} />
      </div>

      <div className="mt-4 flex items-center gap-2">
        <input
          type="text"
          value={input}
          onChange={e => setInput(e.target.value)}
          onKeyDown={e => e.key === 'Enter' && handleSend()}
          placeholder={isLive ? "Live conversation is active" : "Upload a track and let's go..."}
          disabled={isLoading || isLive}
          className="flex-1 bg-black/30 border border-white/10 rounded-lg px-4 py-2 text-sm focus:ring-2 focus:ring-purple-500 focus:outline-none transition"
        />
        <button
          onClick={handleSend}
          disabled={isLoading || !input.trim() || isLive}
          className="p-2 bg-purple-600 rounded-lg disabled:bg-gray-600 hover:bg-purple-500 transition"
          aria-label="Send message"
        >
          <SendIcon />
        </button>
        <button
          onClick={toggleLive}
          className={`p-2 rounded-lg transition ${isLive ? 'bg-red-600 hover:bg-red-500 animate-pulse' : 'bg-cyan-600 hover:bg-cyan-500'}`}
          aria-label={isLive ? "Stop live conversation" : "Start live conversation"}
        >
          {isLive ? <SquareIcon /> : <MicIcon />}
        </button>
        <button
          onClick={() => setIsThinkingMode(p => !p)}
          title="Toggle Thinking Mode (for complex queries)"
          className={`p-2 rounded-lg transition ${isThinkingMode ? 'bg-yellow-500' : 'bg-gray-600 hover:bg-gray-500'}`}
          aria-label="Toggle Thinking Mode"
        >
          <BrainCircuitIcon active={isThinkingMode} />
        </button>
      </div>
    </div>
  );
};

export default AIAssistantPanel;
