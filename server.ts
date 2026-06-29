import express from "express";
import path from "path";
import dotenv from "dotenv";
import fs from "fs";
import { fileURLToPath } from "url";
import { dirname } from "path";
import { GoogleGenAI } from "@google/genai";

// Define __dirname and __filename with a fallback that works in both ES Modules (dev) and CommonJS (prod)
let currentFilename = "";
let currentDirname = "";

try {
  currentFilename = fileURLToPath(import.meta.url);
  currentDirname = dirname(currentFilename);
} catch (e) {
  // CommonJS fallback when compiled or run as CJS
  currentFilename = typeof __filename !== "undefined" ? __filename : "";
  currentDirname = typeof __dirname !== "undefined" ? __dirname : "";
}

// Replace GoogleGenAI Type enum with standard string literals to prevent enum bundling issues
const Type = {
  OBJECT: "OBJECT" as const,
  ARRAY: "ARRAY" as const,
  STRING: "STRING" as const,
  INTEGER: "INTEGER" as const,
};

// Load environment variables
dotenv.config();

const app = express();
app.use(express.json());

const PORT = 3000;

// Initialize GoogleGenAI
const apiKey = process.env.GEMINI_API_KEY;
if (!apiKey) {
  console.warn("WARNING: GEMINI_API_KEY environment variable is not defined. AI functionality will fallback to simulated smart helper modes.");
}

const ai = apiKey
  ? new GoogleGenAI({
      apiKey: apiKey,
      httpOptions: {
        headers: {
          "User-Agent": "aistudio-build",
        },
      },
    })
  : null;

// Helper to clean and parse JSON from Gemini response
function cleanAndParseJSON(text: string | undefined): any {
  if (!text) return null;
  let cleaned = text.trim();
  if (cleaned.startsWith("```json")) {
    cleaned = cleaned.substring(7);
  } else if (cleaned.startsWith("```")) {
    cleaned = cleaned.substring(3);
  }
  if (cleaned.endsWith("```")) {
    cleaned = cleaned.substring(0, cleaned.length - 3);
  }
  cleaned = cleaned.trim();
  try {
    return JSON.parse(cleaned);
  } catch (err) {
    console.error("JSON parsing error on response:", text, err);
    // Return a soft fallback if possible, or rethrow
    throw new Error("Could not parse AI response as valid JSON structure");
  }
}

// 1. AI Study Mentor Chat
app.post("/api/gemini/mentor", async (req, res) => {
  const { messages, userMessage, attachments } = req.body;
  if (!ai) {
    let attachmentSummaryText = "";
    if (attachments && attachments.length > 0) {
      attachmentSummaryText = `\n\nI processed your attached files/images: ${attachments.map((a: any) => `**${a.name}** (${a.type === 'image' ? 'Image' : 'Document'})`).join(", ")}.\n\nHere is a simulated analysis:\n- **Diagram/Visual Analysis**: I detected your uploaded study materials. I recommend focusing on the highlighted components.\n- **PDF Summary**: Extracted critical themes. Key concepts have been flagged for active recall practice.\n- **Handwriting Transcription**: Transcribed the main headers of your handwritten page.`;
    }
    return res.json({
      text: `Hello! I am your calm Momentum AI Study Mentor. I see that your GEMINI_API_KEY is not configured yet. (Configure it in the Secrets panel in AI Studio UI).${attachmentSummaryText}\n\nIn the meantime, let's explore **${userMessage || "your study material"}**. Generally, to master this, you should structure your study in three phases:\n1. **Core Concept Mastery**: Read fundamental articles or documentation.\n2. **Practice Problems**: Solve 3-5 standard exercises daily.\n3. **Active Recall**: Test your memory of the terms without looking.`,
      resources: [
        { title: "Introduction to Study Topic (Wikipedia)", url: "https://wikipedia.org", type: "Article" },
        { title: "Calm Focus Technique", url: "https://youtube.com", type: "Video" }
      ],
      practiceQuestions: [
        {
          question: `What is the most effective way to prevent cognitive fatigue during intensive study sessions of ${userMessage || "your study material"}?`,
          options: [
            "Studying for 5 hours straight with no breaks",
            "Applying the Pomodoro Technique (25m study / 5m breaks)",
            "Consuming excessive caffeine without sleeping",
            "Multi-tasking with social media"
          ],
          answerIndex: 1,
          explanation: "Taking short frequent breaks relaxes the prefrontal cortex and maintains focused energy."
        }
      ]
    });
  }

  try {
    const formattedHistory = (messages || []).map((m: any) => ({
      role: m.sender === "user" ? "user" : "model",
      parts: m.parts ? m.parts : [{ text: m.text }]
    }));

    // Inject system instructions as the model's persona
    const systemPrompt = `You are a warm, calm, and highly supportive AI academic mentor for a student workspace platform named Momentum AI (tagline: "Plan. Learn. Execute. Finish."). Your goals are to help students learn faster, keep them calm under deadline pressure, and provide clear step-by-step guidance.

You are fully multimodal. You can answer questions from images, explain diagrams, read handwritten notes, summarize PDFs/texts, extract study notes, find important topics, suggest resources, and explain complex material step-by-step.

When answering questions:
1. Provide a beautiful, highly pedagogical explanation in clear Markdown. Use short paragraphs, code blocks if necessary, bullet points, and generous line spacing.
2. If the user uploaded images (like assignments, handwritten notes, whiteboards, or diagrams), explain them directly, transcribe handwritten text if requested, and walk through equations or charts step-by-step.
3. If they uploaded PDF or text documents, summarize them, list key important topics, and help extract notes.
4. Formulate 1-2 curated study resource suggestions (such as "Core concepts", "Interactive tutorial", or "Practice sets") with typical reference URLs.
5. construct 1-2 quick multiple-choice Practice Questions based on the concepts to help the user test their immediate recall.

Format your entire output strictly as a JSON object matching this schema:
{
  "text": "Your markdown answer text here. Keep it structured, clear, elegant.",
  "resources": [
    { "title": "Resource title here", "url": "https://example.com/useful-link", "type": "Video" or "Article" or "Documentation" }
  ],
  "practiceQuestions": [
    {
      "question": "Question text here?",
      "options": ["Option A", "Option B", "Option C", "Option D"],
      "answerIndex": 0, // 0-based index of correct option
      "explanation": "Why this is correct."
    }
  ]
}`;

    // Build parts for the latest message
    const latestParts: any[] = [];

    if (attachments && attachments.length > 0) {
      for (const att of attachments) {
        if (att.mimeType && att.data) {
          latestParts.push({
            inlineData: {
              mimeType: att.mimeType,
              data: att.data
            }
          });
        }
      }
    }

    latestParts.push({ text: userMessage || "Explain the uploaded study material step-by-step." });

    const contents = [
      ...formattedHistory,
      {
        role: "user",
        parts: latestParts
      }
    ];

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: contents,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            text: { type: Type.STRING, description: "Pedagogy response markdown text." },
            resources: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  title: { type: Type.STRING },
                  url: { type: Type.STRING },
                  type: { type: Type.STRING }
                },
                required: ["title", "url", "type"]
              }
            },
            practiceQuestions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  options: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING }
                  },
                  answerIndex: { type: Type.INTEGER },
                  explanation: { type: Type.STRING }
                },
                required: ["question", "options", "answerIndex", "explanation"]
              }
            }
          },
          required: ["text", "resources"]
        }
      }
    });

    const parsed = cleanAndParseJSON(response.text);
    res.json(parsed);
  } catch (error: any) {
    console.error("Mentor chat error:", error);
    res.status(500).json({ error: error.message || "Failed to contact mentor AI" });
  }
});

// 2. AI Scheduling & Priority Suggestions
app.post("/api/gemini/suggest-priority", async (req, res) => {
  const { tasks } = req.body;
  if (!tasks || tasks.length === 0) {
    return res.json({ suggestions: [] });
  }

  if (!ai) {
    // Return standard fallback recommendations
    const mockSuggestions = tasks.map((task: any) => {
      let suggestedPriority = task.priority;
      let reason = "Keep progressing steadily to stay ahead of the curve.";
      let estHours = task.estimatedHours || 3;

      if (task.category === "Exam") {
        suggestedPriority = "high";
        reason = "Exams carry heavy grade weights. Prioritize early memory drills.";
        estHours = Math.max(estHours, 6);
      } else if (task.category === "Assignment") {
        suggestedPriority = "medium";
        reason = "Consistent incremental work avoids last-minute panic.";
        estHours = Math.max(estHours, 3);
      }

      return {
        id: task.id,
        suggestedPriority,
        reason,
        estimatedHours: estHours
      };
    });
    return res.json({ suggestions: mockSuggestions });
  }

  try {
    const systemPrompt = `You are a high-performance scheduling assistant for Momentum AI. Your goal is to analyze a student's current list of tasks and suggest optimal priorities ('low', 'medium', or 'high'), a concise 1-sentence strategic reason for the adjustment, and an estimated realistic duration (in hours).
Focus on deadline safety, workload pacing, and task category characteristics (e.g. Exams and Projects are usually High priority).

Format the output strictly as a JSON object containing a 'suggestions' list of items:
{
  "suggestions": [
    {
      "id": "match task id exactly",
      "suggestedPriority": "low" | "medium" | "high",
      "reason": "Strategic explanation for priority.",
      "estimatedHours": 4
    }
  ]
}`;

    const promptText = `Analyze these student tasks and return priority suggestions:\n${JSON.stringify(tasks)}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: promptText,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            suggestions: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  id: { type: Type.STRING },
                  suggestedPriority: { type: Type.STRING },
                  reason: { type: Type.STRING },
                  estimatedHours: { type: Type.INTEGER }
                },
                required: ["id", "suggestedPriority", "reason", "estimatedHours"]
              }
            }
          },
          required: ["suggestions"]
        }
      }
    });

    const parsed = cleanAndParseJSON(response.text);
    res.json(parsed);
  } catch (error: any) {
    console.error("AI prioritization suggestions error:", error);
    res.status(500).json({ error: error.message || "Failed to analyze priorities" });
  }
});

// 3. AI Notes Analyzer (Summaries, Bullets, Questions, Quiz)
app.post("/api/gemini/note-process", async (req, res) => {
  const { title, text } = req.body;
  if (!text) {
    return res.status(400).json({ error: "No content provided to analyze" });
  }

  if (!ai) {
    // Sandbox simulated analyzer
    return res.json({
      summary: `This is a sandbox summary of the note "${title || "Untitled Note"}". It highlights key elements of effective active study sessions, explaining the cognitive load theory and memory consolidation.`,
      quickNotes: [
        "Memory recall is reinforced when tested actively rather than re-reading notes passive-style.",
        "Space study sessions over several days (Spaced Repetition) rather than cramming overnight.",
        "Maintain a calm environment to keep dopamine levels balanced and increase information absorption."
      ],
      importantQuestions: [
        "What is the difference between active recall and passive re-reading?",
        "How does sleep contribute to memory consolidation?"
      ],
      quiz: [
        {
          question: "Which of the following is an active recall strategy?",
          options: [
            "Re-reading the chapter three times",
            "Highlighting text with multi-colored markers",
            "Creating flashcards and writing answers from memory",
            "Leaving the book open under your pillow"
          ],
          correctIndex: 2,
          explanation: "Flashcards actively force your brain to retrieve the information, cementing neural pathways."
        },
        {
          question: "What is the primary benefit of Spaced Repetition?",
          options: [
            "It takes less clock time overall",
            "It flattens the forgetting curve and strengthens long-term storage",
            "It allows studying while sleeping",
            "It removes the need for exams"
          ],
          correctIndex: 1,
          explanation: "By reviewing concepts right before you are about to forget them, you lock them into long-term memory."
        }
      ]
    });
  }

  try {
    const systemPrompt = `You are an elite academic analyzer for Momentum AI. A student uploaded/pasted study notes.
Extract and output a JSON object containing:
1. 'summary': A beautifully written paragraph (3-4 sentences) summarizing the notes.
2. 'quickNotes': 3-5 of the most essential nuggets of information as crisp bullet items.
3. 'importantQuestions': 2-3 deep test-prep questions that might show up on an exam covering these notes.
4. 'quiz': A 3-question multiple-choice quiz based on the notes, containing the 'question', 4 options, a 'correctIndex' (0 to 3), and a clear 'explanation'.

Format your response strictly as a JSON object matching this schema:
{
  "summary": "Elegant high-level summary string",
  "quickNotes": ["Key point 1", "Key point 2", "Key point 3"],
  "importantQuestions": ["Exam Question 1?", "Exam Question 2?"],
  "quiz": [
    {
      "question": "A quiz question?",
      "options": ["Choice 0", "Choice 1", "Choice 2", "Choice 3"],
      "correctIndex": 1,
      "explanation": "Why Choice 1 is correct"
    }
  ]
}`;

    const promptText = `Analyze these study notes titled "${title || "Study Material"}":\n\n${text}`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: promptText,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            summary: { type: Type.STRING },
            quickNotes: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            importantQuestions: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            quiz: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  question: { type: Type.STRING },
                  options: {
                    type: Type.ARRAY,
                    items: { type: Type.STRING }
                  },
                  correctIndex: { type: Type.INTEGER },
                  explanation: { type: Type.STRING }
                },
                required: ["question", "options", "correctIndex", "explanation"]
              }
            }
          },
          required: ["summary", "quickNotes", "importantQuestions", "quiz"]
        }
      }
    });

    const parsed = cleanAndParseJSON(response.text);
    res.json(parsed);
  } catch (error: any) {
    console.error("Notes process error:", error);
    res.status(500).json({ error: error.message || "Failed to process notes" });
  }
});

// 4. AI Rescue Plan (Emergency Mode)
app.post("/api/gemini/rescue-plan", async (req, res) => {
  const { taskName, deadline, remainingTime } = req.body;
  if (!taskName) {
    return res.status(400).json({ error: "Please enter the task name to rescue" });
  }

  if (!ai) {
    // Sandbox simulated rescue plan
    return res.json({
      taskName,
      deadline: deadline || "Immediate",
      remainingTime: remainingTime || "6 Hours",
      whatToStudy: [
        "Core formulas, key syntax definitions, and basic architectural assumptions.",
        "The absolute highest-yield lecture slides (usually slide decks marked Summary or Review)."
      ],
      whatToSkip: [
        "Deep supplementary reading materials and lengthy video series.",
        "Complex edge cases that take longer than 45 minutes to understand and carry less than 5% mark value."
      ],
      stepByStepPlan: [
        {
          step: 1,
          title: "The 30-Minute High-Yield Sweep",
          duration: "30 mins",
          details: "Scan the master review guide or syllabus. Identify the 3 core themes that carry 80% of the value."
        },
        {
          step: 2,
          title: "Active Recall Flash Drills",
          duration: "1 hour",
          details: "Test yourself with basic questions. Do not re-read chapters. Write answers down from memory."
        },
        {
          step: 3,
          title: "Mock Question Speedrun",
          duration: "1.5 hours",
          details: "Open past exams or assignments. Solve them with a strict timer. Grade yourself instantly."
        }
      ],
      fastestStrategy: "Utilize the Pareto 80/20 principle: focus 100% of your energy on major concepts. Skip advanced derivations. Sleep for at least 4 hours before the exam to facilitate critical memory retrieval.",
      confidenceScore: 82
    });
  }

  try {
    const systemPrompt = `You are the Emergency Rescue Coordinator for Momentum AI. Your entire purpose is to help a severely panicked student handle an upcoming deadline for a specific task. They are short on time (e.g., only hours left).
Generate a strict, actionable, highly realistic triage plan.
Be direct, encouraging, and focused entirely on the 80/20 rule (doing the 20% of work that nets 80% of the grade).

Format the output strictly as a JSON object matching this schema:
{
  "taskName": "The task being rescued",
  "deadline": "The deadline given",
  "remainingTime": "The time left",
  "whatToStudy": ["High-yield item 1 to learn", "High-yield item 2 to learn"],
  "whatToSkip": ["Low-yield distraction 1 to ignore", "Low-yield distraction 2 to ignore"],
  "stepByStepPlan": [
    {
      "step": 1,
      "title": "Action title",
      "duration": "E.g. 45 Mins",
      "details": "Action details on what precisely to do"
    }
  ],
  "fastestStrategy": "A powerful 2-3 sentence strategic summary of how to survive this deadline safely.",
  "confidenceScore": 88 // Real-world feasibility percentage (integer between 50 and 99)
}`;

    const promptText = `Create a rescue plan for:\nTask: "${taskName}"\nDeadline: "${deadline}"\nRemaining Time: "${remainingTime}"`;

    const response = await ai.models.generateContent({
      model: "gemini-3.5-flash",
      contents: promptText,
      config: {
        systemInstruction: systemPrompt,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            taskName: { type: Type.STRING },
            deadline: { type: Type.STRING },
            remainingTime: { type: Type.STRING },
            whatToStudy: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            whatToSkip: {
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            stepByStepPlan: {
              type: Type.ARRAY,
              items: {
                type: Type.OBJECT,
                properties: {
                  step: { type: Type.INTEGER },
                  title: { type: Type.STRING },
                  duration: { type: Type.STRING },
                  details: { type: Type.STRING }
                },
                required: ["step", "title", "duration", "details"]
              }
            },
            fastestStrategy: { type: Type.STRING },
            confidenceScore: { type: Type.INTEGER }
          },
          required: ["taskName", "deadline", "remainingTime", "whatToStudy", "whatToSkip", "stepByStepPlan", "fastestStrategy", "confidenceScore"]
        }
      }
    });

    const parsed = cleanAndParseJSON(response.text);
    res.json(parsed);
  } catch (error: any) {
    console.error("Rescue plan error:", error);
    res.status(500).json({ error: error.message || "Failed to generate emergency rescue plan" });
  }
});

// Configure Vite or production static server middleware
async function setupServer() {
  try {
    // Robustly resolve the dist directory containing production static files
    const distPath = path.join(process.cwd(), "dist");
    const distExists = fs.existsSync(distPath) && fs.existsSync(path.join(distPath, "index.html"));

    // Determine dev mode based on whether the executed script is server.ts (meaning tsx development mode)
    const isDev = process.argv[1] && (process.argv[1].endsWith("server.ts") || process.argv[1].endsWith("tsx"));
    const isProduction = !isDev;

    console.log(`Starting Momentum AI server: isProduction=${isProduction}, isDev=${isDev}, NODE_ENV=${process.env.NODE_ENV}, distExists=${distExists}, distPath=${distPath}`);

    if (!isProduction) {
      console.log("Initializing Vite dev server middleware...");
      const { createServer: createViteServer } = await import("vite");
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: "spa",
      });
      app.use(vite.middlewares);
    } else {
      console.log(`Serving static files from production build folder: ${distPath}`);
      app.use(express.static(distPath));
      app.get("*", (req, res) => {
        res.sendFile(path.join(distPath, "index.html"));
      });
    }

    app.listen(PORT, "0.0.0.0", () => {
      console.log(`Momentum AI server successfully running on http://0.0.0.0:${PORT}`);
    });
  } catch (error) {
    console.error("FATAL: Failed to start server:", error);
    process.exit(1);
  }
}

setupServer();
