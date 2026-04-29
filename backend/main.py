from fastapi import FastAPI, UploadFile, File, HTTPException
from pydantic import BaseModel
from typing import Optional, List
import os
from dotenv import load_dotenv
from rag_pipeline import RAGPipeline

load_dotenv()

app = FastAPI(title="Nyaya AI Backend")
rag = RAGPipeline()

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
    with open(temp_path, "wb") as f:
        f.write(content)
    
    try:
        count = rag.ingest_pdf(temp_path)
        os.remove(temp_path)
        return {"status": "success", "chunks_indexed": count}
    except Exception as e:
        if os.path.exists(temp_path):
            os.remove(temp_path)
        raise HTTPException(status_code=500, detail=str(e))

if __name__ == "__main__":
    import uvicorn
    uvicorn.run(app, host="0.0.0.0", port=8000)
