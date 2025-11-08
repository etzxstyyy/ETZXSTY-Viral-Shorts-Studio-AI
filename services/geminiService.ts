import { GoogleGenAI, Type } from "@google/genai";
import { Phase, ConversationState, Option } from '../types';

if (!process.env.API_KEY) {
    console.warn("API_KEY environment variable not set. Using a placeholder.");
}

const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

const optionsSchema = {
    type: Type.ARRAY,
    items: {
        type: Type.OBJECT,
        properties: {
            name: {
                type: Type.STRING,
                description: 'A short, catchy name for the option (1-4 words).',
            },
            reasoning: {
                type: Type.STRING,
                description: 'A concise, one-sentence explanation of why this option contributes to virality.',
            },
            viralityScore: {
                type: Type.INTEGER,
                description: 'An integer between 60 and 97 representing the virality potential.',
            },
            isRecommended: {
                type: Type.BOOLEAN,
                description: 'Set to true for the single best recommendation based on trends and prior user choices.',
            },
        },
        required: ['name', 'reasoning', 'viralityScore'],
    },
};

const getPhaseContext = (phase: Phase): { name: string, examples: string } => {
    switch (phase) {
        case Phase.TOPIC: return { name: 'Topic', examples: '' };
        case Phase.EMOTION: return { name: 'Emotional Intent', examples: 'Examples could include "Shock", "Awe", "Cute/Warm", "Tension", or "Humor".' };
        case Phase.NARRATOR: return { name: 'Narrator POV / Voice', examples: 'Examples could include "Calm storyteller", "High-energy hype narrator", "Deep documentary tone", "Thriller suspense", or "Casual friend telling a story".' };
        case Phase.OUTCOME: return { name: 'Final Emotional Outcome', examples: 'Examples could include "No way...", "That\'s adorable", "I learned something", "I need to share this", or "I want the next part".' };
        default: return { name: '', examples: '' };
    }
};

export const getOptionsForPhase = async (phase: Phase, state: ConversationState): Promise<Option[]> => {
    const phaseContext = getPhaseContext(phase);
    if (!phaseContext.name) return [];

    const prompt = `You are the core AI for "ETZXSTY Viral-Shorts Studio AI". Your user, ETZXSTY, is creating a faceless YouTube Short. Guide them step-by-step.

The user is currently in the "${phaseContext.name}" selection phase (Step ${state.step}).

Here are the user's previous selections, which you MUST use as context:
- Visual Type: ${state.visualType || 'Not selected yet'}
- Topic: ${state.topic || 'Not selected yet'}
- Script Length: ${state.scriptLength || 'Not selected yet'}
- Emotional Intent: ${state.emotionalIntent || 'Not selected yet'}

Your task is to generate 5-7 creative and effective options for the "${phaseContext.name}" phase. ${phaseContext.examples} Critically, you MUST mark exactly one of the options as "Recommended" by setting its 'isRecommended' field to true. This choice should be based on what you predict will have the highest virality potential given the user's prior choices.

Format the response as a valid JSON array of objects. Do not include any other text, just the JSON.`;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
            config: {
                responseMimeType: 'application/json',
                responseSchema: optionsSchema,
            },
        });

        const jsonText = response.text.trim();
        const options = JSON.parse(jsonText);
        return options as Option[];
    } catch (error) {
        console.error("Error fetching options from Gemini:", error);
        return [
            { name: "Error fetching", reasoning: "Could not connect to the AI service. Please check your API key and connection.", viralityScore: 0 },
        ];
    }
};

export const generateScript = async (state: ConversationState): Promise<string> => {
    const prompt = `You are an expert scriptwriter for "ETZXSTY Viral-Shorts Studio AI". Your user, ETZXSTY, has finalized the concept for a faceless YouTube Short.

Here are their choices:
- Visual Type: ${state.visualType}
- Topic: ${state.topic}
- Target Length: ${state.scriptLength}
- Emotional Intent: ${state.emotionalIntent}
- Narrator Style: ${state.narratorStyle}
- Final Viewer Impact: ${state.finalImpact}

Your task is to write a complete, compelling script for a video of approximately ${state.scriptLength} based on these choices.

The script MUST:
- Be an appropriate word count for the target length.
- Start with an extremely strong, attention-grabbing hook in the first 1-3 seconds.
- Be formatted for a faceless video (e.g., using visual cues in parentheses like \`(Visual: Fast-paced montage of historical maps)\`).
- End with a clear Call to Action (e.g., "Follow for more!").

Structure the output in Markdown with the following H2 headings:
## 📜 Script: [Generated Catchy Title]
### Hook
### Main Body
### Call to Action
`;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-pro',
            contents: prompt,
            config: {
                thinkingConfig: { thinkingBudget: 32768 },
            }
        });
        return response.text;
    } catch (error) {
        console.error("Error generating script from Gemini:", error);
        return "## 📜 Error\n\nCould not generate the script. The AI service may be unavailable.";
    }
};

export const generateAddons = async (state: ConversationState): Promise<string> => {
    const prompt = `You are the production assistant for "ETZXSTY Viral-Shorts Studio AI". The script is complete. Now, provide optional creative suggestions to enhance the video.

The concept is:
- Visual Type: ${state.visualType}
- Topic: ${state.topic}
- Emotional Intent: ${state.emotionalIntent}

Provide 5 suggestions for "Optional Add-ons". Format this as a Markdown list. For each item, include a category emoji, a bolded category title, and a specific idea.

Example format:
- 🎙️ **Voiceover Style:** A deep, mysterious narrator voice, speaking slowly.
- 🎵 **Music Mood:** An epic, orchestral background track that builds tension.
- 🖼️ **Visual Direction:** Use kinetic typography and quick cuts between stock footage.
- 🎞️ **B-Roll Ideas:** Clips of old libraries, ticking clocks, and mysterious symbols.
- 🎨 **Thumbnail Concept:** A dark background with a glowing question mark and the text "The Lost Secret?".
`;

    try {
        const response = await ai.models.generateContent({
            model: 'gemini-2.5-flash',
            contents: prompt,
        });
        return `Here are some creative suggestions to bring your script to life:\n\n${response.text}`;
    } catch (error) {
        console.error("Error generating addons from Gemini:", error);
        return "Could not generate suggestions. The AI service may be unavailable.";
    }
};