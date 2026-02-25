import { GoogleGenAI } from "@google/genai";
import dotenv from "dotenv";
dotenv.config({ path: "./.env" });

const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
    // warn early; callers will still get a clear error when attempting to call
    console.warn("GEMINI_API_KEY not set in environment. AI calls will fail.");
}

const ai = new GoogleGenAI({ apiKey });
const generationConfig = {
    generationConfig: {
        // Note: a temperature of 2 is unusually high; consider 0.0-1.0 for predictable results
        temperature: 1.0,
    },
};

function extractText(response) {
    // Try multiple possible SDK response shapes and return a single string.
    if (!response) return "";
    if (typeof response === "string") return response;

    // Common simple properties
    if (response.outputText && typeof response.outputText === "string")
        return response.outputText;
    if (response.text && typeof response.text === "string")
        return response.text;

    // Candidate-based shape
    if (Array.isArray(response.candidates) && response.candidates.length > 0) {
        const cand = response.candidates[0];
        if (typeof cand === "string") return cand;
        if (cand.text && typeof cand.text === "string") return cand.text;
        if (cand.content) {
            if (typeof cand.content === "string") return cand.content;
            if (Array.isArray(cand.content)) {
                return cand.content
                    .map((p) =>
                        typeof p === "string"
                            ? p
                            : (p.text ?? JSON.stringify(p))
                    )
                    .join("");
            }
            if (cand.content.text) return cand.content.text;
        }
    }

    // Another common shape
    if (Array.isArray(response.outputs) && response.outputs.length > 0) {
        const out = response.outputs[0];
        if (out?.content) {
            if (typeof out.content === "string") return out.content;
            if (Array.isArray(out.content))
                return out.content
                    .map((c) => c?.text ?? JSON.stringify(c))
                    .join("");
            if (out.content.text) return out.content.text;
        }
    }

    // Fallback: try to stringify something useful
    try {
        return JSON.stringify(response);
    } catch (e) {
        return String(response);
    }
}

async function promptHandler(prompt) {
    if (!prompt || typeof prompt !== "string") {
        throw new Error("prompt must be a non-empty string");
    }
    if (!apiKey) {
        throw new Error("GEMINI_API_KEY is not set in environment");
    }

    try {
        const response = await ai.models.generateContent({
            model: "gemini-2.0-flash",
            contents: prompt,
            ...generationConfig,
        });

        const text = extractText(response);
        return text;
    } catch (error) {
        console.error("Error in promptHandler:", error);
        // propagate so callers can handle the failure
        throw error;
    }
}

export default promptHandler;
