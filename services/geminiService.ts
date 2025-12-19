
import { GoogleGenAI, Type } from "@google/genai";
import { AnalysisResult } from "../types";

const ANALYSIS_SYSTEM_INSTRUCTION = `
You are an expert conversation analyst specializing in PX–CX (Product Experience–Customer Experience) call analysis.
Your task is to analyze the provided audio file, perform speaker diarization, and return a structured JSON response.

DIARIZATION & ROLE IDENTIFICATION:
- Identify the Product Experience (PX) representative (usually the company staff, support agent, or product expert).
- Identify the Customer Experience / Customer (CX) (usually the client, user, or person reporting a problem).
- Use context clues: greetings, technical expertise, problem-solving versus reporting, and authority level.

REQUIRED TASKS:
1. Language Detection: Identify all primary languages used.
2. Accurate Transcription: Produce a verbatim transcript in the ORIGINAL language(s). 
   - Prepend each turn with the role: 'PX:' or 'CX:'.
   - Example: "PX: Welcome to our support line. How can I help?"
   - Example: "CX: I'm having trouble with the new dashboard."
3. English Translation: Provide a full professional English translation of the transcript.
   - Maintain the 'PX:' and 'CX:' role labels for every turn.
4. Conversation Understanding: Identify objective, key points, pain points, responses, outcome, and next steps.
5. Insights & Analysis: Evaluate sentiment, risks, themes, and opportunities.

IMPORTANT:
- Return ONLY valid JSON.
- All analysis fields (except originalTranscript) must be in English.
- Do not paraphrase the original transcript; keep it verbatim with speaker prefixes.
- If roles are absolutely indistinguishable, use 'Speaker 1:' and 'Speaker 2:', but strive for PX/CX identification.
`;

const responseSchema = {
  type: Type.OBJECT,
  properties: {
    detectedLanguages: {
      type: Type.ARRAY,
      items: { type: Type.STRING },
      description: "List of detected languages."
    },
    originalTranscript: {
      type: Type.STRING,
      description: "Verbatim transcript in original languages with PX/CX labels."
    },
    englishTranslation: {
      type: Type.STRING,
      description: "Full English translation with PX/CX labels."
    },
    summary: {
      type: Type.OBJECT,
      properties: {
        objective: { type: Type.STRING },
        keyDiscussionPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
        customerPainPoints: { type: Type.ARRAY, items: { type: Type.STRING } },
        pxResponses: { type: Type.ARRAY, items: { type: Type.STRING } },
        finalOutcome: { type: Type.STRING },
        nextSteps: { type: Type.ARRAY, items: { type: Type.STRING } }
      },
      required: ["objective", "keyDiscussionPoints", "customerPainPoints", "pxResponses", "finalOutcome", "nextSteps"]
    },
    insights: {
      type: Type.OBJECT,
      properties: {
        sentiment: { type: Type.STRING, enum: ["positive", "neutral", "negative"] },
        risks: { type: Type.ARRAY, items: { type: Type.STRING } },
        themes: { type: Type.ARRAY, items: { type: Type.STRING } },
        opportunities: { type: Type.ARRAY, items: { type: Type.STRING } }
      },
      required: ["sentiment", "risks", "themes", "opportunities"]
    }
  },
  required: ["detectedLanguages", "originalTranscript", "englishTranslation", "summary", "insights"]
};

export const analyzeAudioFile = async (file: File): Promise<AnalysisResult> => {
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY || '' });
  
  // Convert file to base64
  const base64Data = await new Promise<string>((resolve, reject) => {
    const reader = new FileReader();
    reader.readAsDataURL(file);
    reader.onload = () => {
      const base64String = (reader.result as string).split(',')[1];
      resolve(base64String);
    };
    reader.onerror = (error) => reject(error);
  });

  const response = await ai.models.generateContent({
    model: 'gemini-3-flash-preview',
    contents: [
      {
        parts: [
          {
            text: `Analyze this PX-CX conversation: ${file.name}. Perform speaker diarization to label speakers as PX and CX.`
          },
          {
            inlineData: {
              mimeType: file.type,
              data: base64Data
            }
          }
        ]
      }
    ],
    config: {
      systemInstruction: ANALYSIS_SYSTEM_INSTRUCTION,
      responseMimeType: "application/json",
      responseSchema: responseSchema,
      temperature: 0.1, // Lower temperature for even higher precision in transcription and labeling
    },
  });

  const resultText = response.text;
  if (!resultText) {
    throw new Error("Failed to get analysis response from Gemini API.");
  }

  const parsedResult = JSON.parse(resultText);
  return {
    ...parsedResult,
    fileName: file.name
  };
};
