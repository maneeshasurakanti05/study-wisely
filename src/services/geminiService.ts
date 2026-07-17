import { GoogleGenAI, Type } from "@google/genai";

const apiKey = process.env.GEMINI_API_KEY;
const ai = new GoogleGenAI({ apiKey });

export interface StudyContent {
  summary: string;
  keyPoints: string[];
  questions: string[];
  quiz: {
    question: string;
    options: string[];
    correctAnswer: number;
  }[];
}

export async function generateStudyContent(topic: string): Promise<StudyContent> {
  const response = await ai.models.generateContent({
    model: "gemini-3-flash-preview",
    contents: `Generate study material for the topic: "${topic}".`,
    config: {
      systemInstruction: "You are a senior software architect and education expert. Generate clean, structured, memory-efficient responses. Always provide a summary, key points, important questions, and a 3-question multiple choice quiz.",
      responseMimeType: "application/json",
      responseSchema: {
        type: Type.OBJECT,
        properties: {
          summary: { type: Type.STRING, description: "A concise summary of the topic." },
          keyPoints: { type: Type.ARRAY, items: { type: Type.STRING }, description: "A list of key points to remember." },
          questions: { type: Type.ARRAY, items: { type: Type.STRING }, description: "Important questions to test understanding." },
          quiz: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                question: { type: Type.STRING },
                options: { type: Type.ARRAY, items: { type: Type.STRING } },
                correctAnswer: { type: Type.INTEGER, description: "Index of the correct option (0-3)." }
              },
              required: ["question", "options", "correctAnswer"]
            }
          }
        },
        required: ["summary", "keyPoints", "questions", "quiz"]
      }
    }
  });

  const text = response.text;
  if (!text) throw new Error("No response from AI");
  return JSON.parse(text);
}
