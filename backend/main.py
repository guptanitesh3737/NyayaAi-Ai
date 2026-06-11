from fastapi import FastAPI, UploadFile, File, HTTPException, Request, Depends
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel, Field
from typing import Optional, List
import os
import uuid
import time
import logging
from collections import defaultdict
from dotenv import load_dotenv
from rag_pipeline import RAGPipeline

load_dotenv()

logger = logging.getLogger("nyaya-ai")

app = FastAPI(
    title="Nyaya AI Backend",
    docs_url=None if os.getenv("ENVIRONMENT") == "production" else "/docs",
    redoc_url=None if os.getenv("ENVIRONMENT") == "production" else "/redoc",
)

# CORS: restrict origins
allowed_origins = [
    "http://localhost:3000",
    "http://localhost:8000",
]
if os.getenv("APP_URL"):
    allowed_origins.append(os.getenv("APP_URL"))

app.add_middleware(
    CORSMiddleware,
    allow_origins=allowed_origins,
    allow_credentials=True,
    allow_methods=["GET", "POST"],
    allow_headers=["*"],
)

# Simple in-memory rate limiter
_rate_limit_store: dict[str, list[float]] = defaultdict(list)
RATE_LIMIT_MAX = 30
RATE_LIMIT_WINDOW = 60  # seconds

async def rate_limit(request: Request):
    client_ip = request.client.host if request.client else "unknown"
    now = time.time()
    _rate_limit_store[client_ip] = [
        t for t in _rate_limit_store[client_ip] if now - t < RATE_LIMIT_WINDOW
    ]
    if len(_rate_limit_store[client_ip]) >= RATE_LIMIT_MAX:
        raise HTTPException(status_code=429, detail="Too many requests. Please try again later.")
    _rate_limit_store[client_ip].append(now)

rag = RAGPipeline()

MAX_UPLOAD_SIZE = 10 * 1024 * 1024  # 10 MB


class QueryRequest(BaseModel):
    question: str = Field(..., min_length=1, max_length=2000)
    language: str = Field(default="en", pattern="^(en|ne)$")
    category: Optional[str] = None

class QueryResponse(BaseModel):
    answer: str
    sources: List[dict]
    confidence: str
    language: str

@app.on_event("startup")
async def startup_event():
    # Initialize with some seed data if index doesn't exist
    if not os.path.exists("faiss_index"):
        print("Initializing FAISS index with seed data...")
        seed_data = [
            {"text": "Section 34 of Labour Act 2017: Minimum wage entitlement.", "source": "Labour Act 2017"},
            {"text": "Article 18 of Constitution: Equality before law.", "source": "Constitution of Nepal 2015"},
        ]
        rag.seed_data(seed_data)

@app.get("/api/health")
def health():
    return {"status": "ok", "version": "1.0.0"}

@app.get("/api/categories")
def get_categories():
    return {
        "categories": [
            {"id": "labour", "en": "Labour Rights", "ne": "श्रम अधिकार"},
            {"id": "property", "en": "Property & Land", "ne": "सम्पत्ति र भूमि"},
            {"id": "criminal", "en": "Criminal Law", "ne": "फौजदारी कानून"},
            {"id": "constitution", "en": "Constitutional Rights", "ne": "संवैधानिक अधिकार"},
        ]
    }

@app.post("/api/query", response_model=QueryResponse, dependencies=[Depends(rate_limit)])
async def query(request: QueryRequest):
    try:
        result = rag.query(request.question, request.language)
        return {
            "answer": result["answer"],
            "sources": result["sources"],
            "confidence": result["confidence"],
            "language": request.language
        }
    except Exception as e:
        logger.exception("Query processing error")
        raise HTTPException(status_code=500, detail="An internal error occurred while processing your query.")

async def verify_ingest_key(request: Request):
    ingest_key = os.getenv("INGEST_API_KEY")
    if ingest_key:
        provided = request.headers.get("x-api-key") or (
            request.headers.get("authorization", "").replace("Bearer ", "")
        )
        if provided != ingest_key:
            raise HTTPException(status_code=401, detail="Unauthorized. Valid API key required for document ingestion.")


@app.post("/api/ingest", dependencies=[Depends(rate_limit), Depends(verify_ingest_key)])
async def ingest(file: UploadFile = File(...)):
    if not file.filename or not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")
    if file.content_type and file.content_type != "application/pdf":
        raise HTTPException(status_code=400, detail="Only PDF files are supported.")

    content = await file.read()
    if len(content) > MAX_UPLOAD_SIZE:
        raise HTTPException(status_code=413, detail="File exceeds maximum allowed size of 10 MB.")

    # Sanitize filename to prevent path traversal
    safe_name = f"temp_{uuid.uuid4().hex}.pdf"
    temp_path = os.path.join("/tmp", safe_name)
    with open(temp_path, "wb") as f:
        f.write(content)
    
    try:
        count = rag.ingest_pdf(temp_path)
        os.remove(temp_path)
        return {"status": "success", "chunks_indexed": count}
    except Exception as e:
        if os.path.exists(temp_path):
            os.remove(temp_path)
        logger.exception("Ingest processing error")
        raise HTTPException(status_code=500, detail="An internal error occurred during document processing.")

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
