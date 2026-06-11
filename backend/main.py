import logging
from fastapi import FastAPI, UploadFile, File, HTTPException
from pydantic import BaseModel
from typing import Optional, List
import os
from dotenv import load_dotenv
from rag_pipeline import RAGPipeline

load_dotenv()
logger = logging.getLogger(__name__)

app = FastAPI(title="Nyaya AI Backend")

try:
    rag = RAGPipeline()
except Exception as e:
    logger.critical("Failed to initialise RAGPipeline: %s", e)
    raise

class QueryRequest(BaseModel):
    question: str
    language: str = "en"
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
        logger.info("Initializing FAISS index with seed data...")
        seed_data = [
            {"text": "Section 34 of Labour Act 2017: Minimum wage entitlement.", "source": "Labour Act 2017"},
            {"text": "Article 18 of Constitution: Equality before law.", "source": "Constitution of Nepal 2015"},
        ]
        try:
            rag.seed_data(seed_data)
        except Exception as e:
            logger.error("Failed to seed initial data: %s", e)
            raise RuntimeError(f"Startup seeding failed: {e}") from e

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

@app.post("/api/query", response_model=QueryResponse)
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
        raise HTTPException(status_code=500, detail=str(e))

@app.post("/api/ingest")
async def ingest(file: UploadFile = File(...)):
    if not file.filename.endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF files are supported")
    
    content = await file.read()
    temp_path = f"temp_{file.filename}"
    try:
        with open(temp_path, "wb") as f:
            f.write(content)
    except OSError as e:
        raise HTTPException(status_code=500, detail=f"Failed to save uploaded file: {e}")

    try:
        count = rag.ingest_pdf(temp_path)
        return {"status": "success", "chunks_indexed": count}
    except Exception as e:
        raise HTTPException(status_code=500, detail=str(e))
    finally:
        try:
            os.remove(temp_path)
        except OSError as cleanup_err:
            logger.warning("Failed to clean up temp file '%s': %s", temp_path, cleanup_err)

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
