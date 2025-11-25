import { GoogleGenAI } from "@google/genai";

export const geminiService = {
  askGemini: async (prompt: string): Promise<string> => {
    try {
      const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
      const response = await ai.models.generateContent({
        model: 'gemini-2.5-flash',
        contents: prompt,
        config: {
          systemInstruction: "You are a helpful home lab assistant. Keep answers concise, technical, and formatted in Markdown.",
        }
      });
      
      return response.text || "No response generated.";
    } catch (error) {
      console.error("Gemini API Error:", error);
      return `Error: ${error instanceof Error ? error.message : "Unknown error"}`;
    }
  }
};