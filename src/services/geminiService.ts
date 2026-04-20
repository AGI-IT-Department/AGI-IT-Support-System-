import { GoogleGenAI } from "@google/genai";
import { TicketPriority } from "../types";

let aiClient: GoogleGenAI | null = null;

function getAiClient() {
  if (!aiClient) {
    const apiKey = process.env.GEMINI_API_KEY;
    
    if (!apiKey) {
      console.warn("GEMINI_API_KEY not found. Analysis features will be limited.");
      return null;
    }
    aiClient = new GoogleGenAI({ apiKey });
  }
  return aiClient;
}

export async function analyzeTicket(title: string, description: string): Promise<{ 
  suggestedPriority: TicketPriority;
  summary: string;
  tags: string[];
}> {
  try {
    const ai = getAiClient();
    if (!ai) {
      return { suggestedPriority: "Medium", summary: title, tags: ["General"] };
    }

    const prompt = `Analyze this IT support ticket. 
    Title: ${title}
    Description: ${description}
    
    Return a JSON object with:
    - suggestedPriority: "High" (if critical system down, multiple users affected, or safety risk), "Medium" (individual productivity hit), or "Low" (info request, minor glitch)
    - summary: A 1-sentence concise tech summary
    - tags: Array of 3 relevant technical tags`;

    const response = await ai.models.generateContent({
      model: "gemini-3-flash-preview",
      contents: [{ role: "user", parts: [{ text: prompt }] }],
      config: {
        responseMimeType: "application/json",
      }
    });

    const text = response.text || "{}";
    const result = JSON.parse(text);

    return {
      suggestedPriority: result.suggestedPriority || "Medium",
      summary: result.summary || "IT Support Request",
      tags: result.tags || ["General"]
    };
  } catch (error) {
    console.error("Gemini Analysis failed:", error);
    return {
      suggestedPriority: "Medium",
      summary: title,
      tags: []
    };
  }
}
