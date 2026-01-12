
import { GoogleGenAI } from "@google/genai";

const PROMPT = `
Keep the person's face and features exactly as they are in the original photo. 
Change the background to a sophisticated, modern IT startup office with sleek furniture, glass partitions, and some indoor plants. 
Change the person's outfit to a neat, stylish business casual look (e.g., a well-fitted blazer, a premium sweater, or a clean button-down shirt). 
Ensure the lighting and composition look natural and professional.
`;

export const transformFaceImage = async (base64Image: string, mimeType: string): Promise<string> => {
  if (!process.env.API_KEY) {
    throw new Error('API key is missing. Please select an API key first.');
  }

  // Create instance right before call as per guidelines, passing API key directly
  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });
  
  try {
    const response = await ai.models.generateContent({
      model: 'gemini-2.5-flash-image',
      contents: {
        parts: [
          {
            inlineData: {
              data: base64Image.split(',')[1],
              mimeType: mimeType,
            },
          },
          {
            text: PROMPT,
          },
        ],
      },
    });

    if (!response.candidates?.[0]?.content?.parts) {
      throw new Error('Failed to generate image parts');
    }

    // Find the image part as per guidelines (do not assume it is the first part)
    for (const part of response.candidates[0].content.parts) {
      if (part.inlineData) {
        return `data:${part.inlineData.mimeType};base64,${part.inlineData.data}`;
      }
    }

    throw new Error('No image returned from the model');
  } catch (error: any) {
    console.error('Gemini API Error:', error);
    if (error.message?.includes("Requested entity was not found")) {
      throw new Error('API_KEY_RESET_REQUIRED');
    }
    throw error;
  }
};
