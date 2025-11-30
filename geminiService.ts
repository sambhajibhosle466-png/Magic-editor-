import { GoogleGenAI } from "@google/genai";
import { TransformationType } from "../types";

// Initialize the Gemini API client
// The API key is injected via process.env.API_KEY
const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const MODEL_NAME = 'gemini-2.5-flash-image';

export const transformImage = async (
  base64Image: string,
  mimeType: string,
  type: TransformationType,
  customPrompt?: string,
  maskBase64?: string
): Promise<string> => {
  try {
    let prompt = "";
    const parts: any[] = [];

    // Part 1: The Original Image
    parts.push({
      inlineData: {
        data: base64Image,
        mimeType: mimeType,
      },
    });

    // Part 2: The Mask (if applicable)
    // We send the mask as a second image and instruct the model to use it.
    if (type === TransformationType.BRUSH_EDIT && maskBase64) {
      parts.push({
        inlineData: {
          data: maskBase64,
          mimeType: "image/png",
        },
      });
      
      prompt = `Using the second image provided as a mask (where the white/colored strokes indicate the target area), edit the first image. 
      The goal is: ${customPrompt || "edit this area to match the context"}. 
      Only change the area covered by the mask. Keep the rest of the image exactly the same. Maintain high realism.`;
    } else {
      // Standard prompts
      if (type === TransformationType.YOUNG) {
        prompt = "Edit this image to make the person look significantly younger, like a child or teenager. Maintain realism and the original composition.";
      } else if (type === TransformationType.OLD) {
        prompt = "Edit this image to make the person look significantly older, with wrinkles and gray hair suitable for an elderly person. Maintain realism and the original composition.";
      } else if (type === TransformationType.CUSTOM && customPrompt) {
        prompt = customPrompt;
      } else {
        throw new Error("Invalid transformation request");
      }
    }

    // Add prompt text
    parts.push({ text: prompt });

    const response = await ai.models.generateContent({
      model: MODEL_NAME,
      contents: {
        parts: parts,
      },
    });

    // Iterate through parts to find the image part
    if (response.candidates?.[0]?.content?.parts) {
      for (const part of response.candidates[0].content.parts) {
        if (part.inlineData && part.inlineData.data) {
          return `data:image/png;base64,${part.inlineData.data}`;
        }
      }
    }

    throw new Error("No image data found in response");
  } catch (error) {
    console.error("Gemini API Error:", error);
    throw error;
  }
};