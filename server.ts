import "dotenv/config";
import express from "express";
import { createServer as createViteServer } from "vite";
import path from "path";
import cors from "cors";
import helmet from "helmet";
import rateLimit from "express-rate-limit";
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

// Constants
const PORT = 3000;
const IS_PROD = process.env.NODE_ENV === "production";

const MAX_FILE_SIZE = 10 * 1024 * 1024; // 10 MB
const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: MAX_FILE_SIZE },
});

// Seed Legal Data (from user request)
const SEED_DATA = [
  { text: "Section 34 of the Labour Act 2017: Every worker is entitled to a minimum wage as determined by the government.", source: "Labour Act 2017" },
  { text: "Section 35 of the Labour Act 2017: Working hours shall not exceed 8 hours per day and 48 hours per week.", source: "Labour Act 2017" },
  { text: "Section 52 of the Labour Act 2017: Workers are entitled to paid annual leave of 12 days after one year of continuous service.", source: "Labour Act 2017" },
  { text: "Section 53 of the Labour Act 2017: Female workers are entitled to 98 days of maternity leave, of which 60 days shall be with full pay.", source: "Labour Act 2017" },
  { text: "Section 112 of the Labour Act 2017: Workers shall receive gratuity at the rate of one month salary for each year of service upon termination.", source: "Labour Act 2017" },
  { text: "Article 16: Every person shall have the right to live with dignity.", source: "Constitution of Nepal 2015" },
  { text: "Article 17: Freedom of thought and expression is guaranteed to every citizen.", source: "Constitution of Nepal 2015" },
  { text: "Article 18: All citizens shall be equal before the law. No discrimination based on origin, religion, race, caste, tribe, sex, economic condition, language, region, ideology, or similar grounds.", source: "Constitution of Nepal 2015" },
  { text: "Article 21: Every person who is arrested shall have the right to be informed of the grounds for arrest at the time of arrest.", source: "Constitution of Nepal 2015" },
  { text: "Article 22: No person shall be subjected to torture or cruel, inhuman or degrading treatment.", source: "Constitution of Nepal 2015" },
  { text: "The Muluki Civil Code 2017: Marriage is a permanent, inviolable, and holy union based on free consent and mutual love between a man and a woman.", source: "Muluki Civil Code 2017" },
  { text: "Section 70 of the Muluki Civil Code 2017: A man and a woman may conclude marriage if they have attained twenty years of age.", source: "Muluki Civil Code 2017" },
  { text: "The Companies Act 2006: Any person desiring to incorporate a company for the purpose of carrying on any business or profession may incorporate a company.", source: "Companies Act 2006" },
  { text: "Section 3 of the Companies Act 2006: A company may be a private company or a public company.", source: "Companies Act 2006" },
  { text: "Income Tax Act 2002: Tax shall be levied on the income of every person for each income year.", source: "Income Tax Act 2002" },
  { text: "Section 4 of the Income Tax Act 2002: Resident persons are taxed on their worldwide income, while non-residents are taxed only on income sourced in Nepal.", source: "Income Tax Act 2002" },
];

async function setupApp() {
  const app = express();

  // Security headers
  app.use(helmet({
    contentSecurityPolicy: IS_PROD ? undefined : false,
    crossOriginEmbedderPolicy: false,
  }));

  // CORS: restrict to known origins
  const allowedOrigins = [
    "http://localhost:3000",
    "http://localhost:8000",
    process.env.APP_URL,
  ].filter(Boolean) as string[];

  app.use(cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        callback(null, true);
      } else {
        callback(new Error("Not allowed by CORS"));
      }
    },
    methods: ["GET", "POST"],
    credentials: true,
  }));

  // Rate limiting
  const apiLimiter = rateLimit({
    windowMs: 60 * 1000, // 1 minute
    max: 30, // 30 requests per minute per IP
    standardHeaders: true,
    legacyHeaders: false,
    message: { error: "Too many requests, please try again later." },
  });
  app.use("/api/", apiLimiter);

  app.use(express.json({ limit: "1mb" }));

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
    res.json({
      categories: [
        { id: "labour", en: "Labour Rights", ne: "श्रम अधिकार" },
        { id: "property", en: "Property & Land", ne: "सम्पत्ति र भूमि" },
        { id: "criminal", en: "Criminal Law", ne: "फौजदारी कानून" },
        { id: "consumer", en: "Consumer Rights", ne: "उपभोक्ता अधिकार" },
        { id: "women", en: "Women & Children Rights", ne: "महिला तथा बालबालिका अधिकार" },
        { id: "constitution", en: "Constitutional Rights", ne: "संवैधानिक अधिकार" },
        { id: "government", en: "Government Procedures", ne: "सरकारी प्रक्रियाहरू" },
        { id: "family", en: "Family Law", ne: "पारिवारिक कानून" },
        { id: "business", en: "Business Law", ne: "व्यवसाय कानून" },
        { id: "tax", en: "Tax Law", ne: "कर कानून" },
      ]
    });
  });

  app.post("/api/query", async (req, res) => {
    const { question, language, category } = req.body;

    // Input validation
    if (!question || typeof question !== "string" || question.trim().length === 0) {
      return res.status(400).json({ error: "A valid question is required." });
    }
    if (question.length > 2000) {
      return res.status(400).json({ error: "Question exceeds maximum length of 2000 characters." });
    }
    const validLanguages = ["en", "ne"];
    const lang = validLanguages.includes(language) ? language : "en";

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
ANSWER IN ${lang === 'ne' ? 'Nepali' : 'English'}:`;

      // 3. Call LLM
      const answer = await callLLM(systemPrompt);

      res.json({
        answer,
        sources: results.map(r => ({ text: r.pageContent, source: r.metadata.source })),
        confidence: results.length > 0 ? "high" : "low",
        language: lang
      });
    } catch (error: any) {
      console.error("Query Error:", error);
      res.status(500).json({ error: "An internal error occurred while processing your query." });
    }
  });

  app.post("/api/ingest", upload.single("file"), async (req, res) => {
    // Require API key for document ingestion
    const ingestKey = process.env.INGEST_API_KEY;
    if (ingestKey) {
      const provided = req.headers["x-api-key"] || req.headers["authorization"]?.replace("Bearer ", "");
      if (provided !== ingestKey) {
        return res.status(401).json({ error: "Unauthorized. Valid API key required for document ingestion." });
      }
    }

    if (!req.file) {
      return res.status(400).json({ error: "No file uploaded" });
    }

    // Validate file type
    if (!req.file.originalname.toLowerCase().endsWith(".pdf") || req.file.mimetype !== "application/pdf") {
      return res.status(400).json({ error: "Only PDF files are supported." });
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
      res.status(500).json({ error: "An internal error occurred during document processing." });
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
