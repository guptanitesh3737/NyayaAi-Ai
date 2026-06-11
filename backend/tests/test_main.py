import pytest
import sys
import os
from unittest.mock import patch, MagicMock

# Mock all heavy dependencies before importing application code
sys.modules["langchain"] = MagicMock()
sys.modules["langchain.vectorstores"] = MagicMock()
sys.modules["langchain.embeddings"] = MagicMock()
sys.modules["langchain.docstore"] = MagicMock()
sys.modules["langchain.docstore.document"] = MagicMock()
sys.modules["groq"] = MagicMock()
sys.modules["fitz"] = MagicMock()

# Add backend to path
sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))

# Now patch RAGPipeline before importing main
with patch("rag_pipeline.RAGPipeline") as MockRAGPipeline:
    mock_rag = MagicMock()
    MockRAGPipeline.return_value = mock_rag
    from main import app

from fastapi.testclient import TestClient

client = TestClient(app)


class TestHealthEndpoint:
    def test_health_returns_ok(self):
        response = client.get("/api/health")
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "ok"
        assert data["version"] == "1.0.0"


class TestCategoriesEndpoint:
    def test_categories_returns_list(self):
        response = client.get("/api/categories")
        assert response.status_code == 200
        data = response.json()
        assert "categories" in data
        categories = data["categories"]
        assert len(categories) == 4

    def test_categories_have_required_fields(self):
        response = client.get("/api/categories")
        data = response.json()
        for cat in data["categories"]:
            assert "id" in cat
            assert "en" in cat
            assert "ne" in cat

    def test_categories_include_labour(self):
        response = client.get("/api/categories")
        data = response.json()
        ids = [c["id"] for c in data["categories"]]
        assert "labour" in ids

    def test_categories_include_constitution(self):
        response = client.get("/api/categories")
        data = response.json()
        ids = [c["id"] for c in data["categories"]]
        assert "constitution" in ids


class TestQueryEndpoint:
    def test_query_returns_answer(self):
        mock_rag.query.return_value = {
            "answer": "The minimum wage is determined by the government.",
            "sources": [{"text": "Section 34", "source": "Labour Act 2017"}],
            "confidence": "high",
        }
        response = client.post(
            "/api/query",
            json={"question": "What is the minimum wage?", "language": "en"},
        )
        assert response.status_code == 200
        data = response.json()
        assert "answer" in data
        assert "sources" in data
        assert "confidence" in data
        assert data["language"] == "en"

    def test_query_with_nepali_language(self):
        mock_rag.query.return_value = {
            "answer": "न्यूनतम पारिश्रमिक सरकारले तोक्छ।",
            "sources": [],
            "confidence": "low",
        }
        response = client.post(
            "/api/query",
            json={"question": "न्यूनतम पारिश्रमिक", "language": "ne"},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["language"] == "ne"

    def test_query_with_category(self):
        mock_rag.query.return_value = {
            "answer": "Answer",
            "sources": [],
            "confidence": "high",
        }
        response = client.post(
            "/api/query",
            json={
                "question": "test",
                "language": "en",
                "category": "labour",
            },
        )
        assert response.status_code == 200

    def test_query_missing_question_returns_422(self):
        response = client.post("/api/query", json={"language": "en"})
        assert response.status_code == 422

    def test_query_handles_rag_error(self):
        mock_rag.query.side_effect = Exception("LLM error")
        response = client.post(
            "/api/query",
            json={"question": "test", "language": "en"},
        )
        assert response.status_code == 500
        mock_rag.query.side_effect = None


class TestIngestEndpoint:
    def test_ingest_rejects_non_pdf(self):
        response = client.post(
            "/api/ingest",
            files={"file": ("test.txt", b"some content", "text/plain")},
        )
        assert response.status_code == 400

    def test_ingest_accepts_pdf(self):
        mock_rag.ingest_pdf.return_value = 5
        pdf_header = b"%PDF-1.4 fake content"
        response = client.post(
            "/api/ingest",
            files={"file": ("test.pdf", pdf_header, "application/pdf")},
        )
        assert response.status_code == 200
        data = response.json()
        assert data["status"] == "success"
        assert data["chunks_indexed"] == 5
