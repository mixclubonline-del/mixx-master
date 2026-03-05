

import { GoogleGenAI, Chat, GenerateContentResponse, Part, Modality } from "@google/genai";
import { mixerControls, faderControls, savePreset, loadPreset, listPresets } from './tools';

let ai: GoogleGenAI;
let chat: Chat;

const getAI = () => {
    if (!ai) {
        if (!process.env.API_KEY) {
            throw new Error("API_KEY environment variable not set");
        }
        ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
    }
    return ai;
}

const getChat = () => {
    if (!chat) {
        const aiInstance = getAI();
        const allTools = [mixerControls, faderControls, savePreset, loadPreset, listPresets];
        chat = aiInstance.chats.create({
            model: 'gemini-2.5-flash',
            config: {
                systemInstruction: 'You are PrimeBot 4.0, an AI assistant for music producers. You can control the mixer and manage mixer presets. When asked to change settings or handle presets, use the provided tools. Be concise, helpful, and slightly futuristic in your tone.',
                tools: [{ functionDeclarations: allTools }]
            },
        });
    }
    return chat;
}

export const sendMessage = async (message: string): Promise<GenerateContentResponse> => {
    try {
        const chatInstance = getChat();
        const result = await chatInstance.sendMessage({ message });
        return result;
    } catch (error) {
        console.error("Gemini chat error:", error);
        throw error;
    }
};

export const sendToolResult = async(toolResult: Part[]): Promise<GenerateContentResponse> => {
     try {
        const chatInstance = getChat();
        // FIX: The `sendMessage` method expects a `SendMessageParameters` object, so we wrap the tool result parts in it.
        const result = await chatInstance.sendMessage({ message: toolResult });
        return result;
    } catch (error) {
        console.error("Gemini chat error sending tool result:", error);
        throw error;
    }
}


export const getComplexResponse = async (prompt: string): Promise<string> => {
    try {
        const aiInstance = getAI();
        const result: GenerateContentResponse = await aiInstance.models.generateContent({
            model: 'gemini-2.5-pro',
            contents: prompt,
            config: {
                thinkingConfig: { thinkingBudget: 32768 }
            }
        });
        return result.text;
    } catch (error) {
        console.error("Gemini complex response error:", error);
        return "There was an error processing your complex request.";
    }
};

export const analyzeAudio = async (base64Audio: string, mimeType: string): Promise<string> => {
    try {
        const aiInstance = getAI();
        const response = await aiInstance.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: {
                parts: [
                    {
                        inlineData: {
                            mimeType: mimeType,
                            data: base64Audio
                        }
                    },
                    {
                        text: "Analyze this audio track snippet. Provide a concise summary with the following sections:\n\n**Genre:** [Identify Genre]\n**Mood:** [Describe Mood/Vibe]\n**Mastering Suggestions:**\n- [Suggestion 1]\n- [Suggestion 2]\n- [Suggestion 3]\n\nFocus on technical audio characteristics relevant to mastering (dynamics, frequency balance, stereo width)."
                    }
                ]
            }
        });
        return response.text || "No analysis generated.";
    } catch (error) {
        console.error("Audio analysis error:", error);
        throw error;
    }
};

export const connectLive = (callbacks: any) => {
    const aiInstance = getAI();
    const allTools = [mixerControls, faderControls, savePreset, loadPreset, listPresets];
    return aiInstance.live.connect({
        model: 'gemini-2.5-flash-native-audio-preview-09-2025',
        callbacks,
        config: {
            // FIX: Use the Modality enum instead of a string literal.
            responseModalities: [Modality.AUDIO],
            inputAudioTranscription: {},
            outputAudioTranscription: {},
            speechConfig: {
                voiceConfig: { prebuiltVoiceConfig: { voiceName: 'Zephyr' } },
            },
            systemInstruction: 'You are a helpful and friendly music production assistant. You can control the mixer and manage presets. Use the provided tools to change settings when asked. Keep your answers brief and to the point.',
            tools: [{ functionDeclarations: allTools }]
        }
    });
};