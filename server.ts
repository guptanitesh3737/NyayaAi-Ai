import "dotenv/config";
import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import cors from "cors";
import { GoogleGenerativeAIEmbeddings } from "@langchain/google-genai";
import { MemoryVectorStore } from "@langchain/classic/vectorstores/memory";
import { Document } from "@langchain/core/documents";
import { ChatGoogleGenerativeAI } from "@langchain/google-genai";
import { RecursiveCharacterTextSplitter } from "@langchain/textsplitters";
import { StringOutputParser } from "@langchain/core/output_parsers";
import axios from "axios";
// @ts-expect-error - pdf-parse does not have types
import pdf from "pdf-parse";
import multer from "multer";
import { SEED_DATA } from "./server/seed-data";
import { API_CATEGORIES } from "./server/categories";

// Constants
const PORT = 3000;
const IS_PROD = process.env.NODE_ENV === "production";

const upload = multer({ storage: multer.memoryStorage() });

async function setupApp() {
  const app = express();
  app.use(cors());
  app.use(express.json());

  // Initialize Vector Store
  if (!process.env.GEMINI_API_KEY) {
    console.warn("GEMINI_API_KEY is not set. Vector store might fail.");
  }

  const embeddings = new GoogleGenerativeAIEmbeddings({
    apiKey: process.env.GEMINI_API_KEY || "dummy-key",
    model: "embedding-001",
  });

  const vectorStore = new MemoryVectorStore(embeddings);
  
  console.log("PDF Parser available:", typeof pdf === 'function');
  
  // Seed initial data (background)
  console.log("Seeding legal documents in background...");
  vectorStore.addDocuments(
    SEED_DATA.map(d => new Document({ pageContent: d.text, metadata: { source: d.source } }))
  ).then(() => {
    console.log("Background seeding complete.");
  }).catch(err => {
    console.error("Background seeding failed:", err);
  });

  // LLM Setup
  const geminiModel = new ChatGoogleGenerativeAI({
    apiKey: process.env.GEMINI_API_KEY,
    model: "gemini-1.5-flash",
    temperature: 0.1,
  });

  const getLLM = () => {
    if (process.env.GROQ_API_KEY) {
      return async (prompt: string) => {
        try {
          const response = await axios.post("https://api.groq.com/openai/v1/chat/completions", {
            model: "llama3-70b-8192",
            messages: [{ role: "user", content: prompt }],
            temperature: 0.1
          }, {
            headers: { "Authorization": `Bearer ${process.env.GROQ_API_KEY}` }
          });
          return response.data.choices[0].message.content;
        } catch (error) {
          console.error("Groq API Error, falling back to Gemini:", error);
          const chain = geminiModel.pipe(new StringOutputParser());
          return await chain.invoke(prompt);
        }
      };
    }
    
    return async (prompt: string) => {
      const chain = geminiModel.pipe(new StringOutputParser());
      return await chain.invoke(prompt);
    };
  };

  const callLLM = getLLM();

  // API Routes
  app.get("/api/health", (req, res) => {
    res.json({ status: "ok", version: "1.0.0" });
  });

  app.get("/api/categories", (req, res) => {
    res.json({ categories: API_CATEGORIES });
  });

  app.post("/api/query", async (req, res) => {
    const { question, language, category } = req.body;
    
    try {
      // 1. Retrieve relevant chunks
      const results = await vectorStore.similaritySearch(question, 5);
      const context = results.length > 0 
        ? results.map(r => `[Source: ${r.metadata.source}] ${r.pageContent}`).join("\n\n")
        : "No specific legal context found.";

      // 2. Build system prompt
      const systemPrompt = `You are Nyaya AI, a specialized legal assistant for Nepal.
Current Legal Category: ${category || 'General Inquiry'}

INSTRUCTIONS:
1. PRIORITIZE information from the provided CONTEXT. This context includes specific Nepalese laws and documents uploaded by the user.
2. If the answer is found in the CONTEXT, provide it clearly and always cite the [Source] mentioned.
3. If the answer is NOT specifically found in the CONTEXT, you MUST clearly state: "I could not find specific information regarding this in the provided context or uploaded documents." You may then provide a general guideline based on typical Nepalese legal principles if relevant, but the "not found" statement must come first.
4. Always respond in the same language the user asked in (Nepali or English).
5. Use simple, clear, and empathetic language suitable for a non-lawyer.
6. MANDATORY DISCLAIMER: Always end your response with: "Disclaimer: This information is for general awareness only and does not constitute formal legal advice. Please consult a registered legal professional for specific legal issues."

CONTEXT:
${context}

USER QUESTION: ${question}
ANSWER IN ${language === 'ne' ? 'Nepali' : 'English'}:`;

      // 3. Call LLM
      const answer = await callLLM(systemPrompt);

      res.json({
        answer,
        sources: results.map(r => ({ text: r.pageContent, source: r.metadata.source })),
        confidence: results.length > 0 ? "high" : "low",
        language
      });
    } catch (error: any) {
      console.error("Query Error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  app.post("/api/ingest", upload.single("file"), async (req, res) => {
    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    try {
      const pdfData = await pdf(req.file.buffer);
      const text = pdfData.text;
      
      const textSplitter = new RecursiveCharacterTextSplitter({
        chunkSize: 1000,
        chunkOverlap: 200,
      });

      const docs = await textSplitter.createDocuments([text]);
      // Add source metadata
      docs.forEach(doc => {
        doc.metadata = { source: req.file?.originalname || "Uploaded Document" };
      });

      await vectorStore.addDocuments(docs);
      
      res.json({ status: "success", chunks_indexed: docs.length });
    } catch (error: any) {
      console.error("Ingest Error:", error);
      res.status(500).json({ error: error.message });
    }
  });

  // Vite Middleware
  if (!IS_PROD) {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.join(process.cwd(), "dist");
    app.use(express.static(distPath));
    app.get("*", (req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

setupApp();
