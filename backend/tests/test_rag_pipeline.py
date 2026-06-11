import pytest
import sys
import os
from unittest.mock import patch, MagicMock

# Mock all heavy dependencies before importing
sys.modules["langchain"] = MagicMock()
sys.modules["langchain.vectorstores"] = MagicMock()
sys.modules["langchain.embeddings"] = MagicMock()
sys.modules["langchain.docstore"] = MagicMock()
sys.modules["langchain.docstore.document"] = MagicMock()
sys.modules["groq"] = MagicMock()
sys.modules["fitz"] = MagicMock()

sys.path.insert(0, os.path.join(os.path.dirname(__file__), ".."))


class TestRAGPipelineInit:
    @patch("rag_pipeline.Groq")
    @patch("rag_pipeline.HuggingFaceEmbeddings")
    def test_initializes_with_embeddings(self, mock_embeddings, mock_groq):
        from rag_pipeline import RAGPipeline

        pipeline = RAGPipeline()
        mock_embeddings.assert_called_once_with(
            model_name="paraphrase-multilingual-MiniLM-L12-v2"
        )
        assert pipeline.vector_store is None

    @patch("rag_pipeline.Groq")
    @patch("rag_pipeline.HuggingFaceEmbeddings")
    def test_initializes_groq_client(self, mock_embeddings, mock_groq):
        from rag_pipeline import RAGPipeline

        RAGPipeline()
        mock_groq.assert_called_once()


class TestRAGPipelineSeedData:
    @patch("rag_pipeline.FAISS")
    @patch("rag_pipeline.Groq")
    @patch("rag_pipeline.HuggingFaceEmbeddings")
    def test_seed_data_creates_vector_store(
        self, mock_embeddings, mock_groq, mock_faiss
    ):
        from rag_pipeline import RAGPipeline

        pipeline = RAGPipeline()
        data = [
            {"text": "Section 34", "source": "Labour Act 2017"},
            {"text": "Article 16", "source": "Constitution 2015"},
        ]

        mock_vs = MagicMock()
        mock_faiss.from_documents.return_value = mock_vs

        pipeline.seed_data(data)

        mock_faiss.from_documents.assert_called_once()
        mock_vs.save_local.assert_called_once_with("faiss_index")
        assert pipeline.vector_store is mock_vs

    @patch("rag_pipeline.FAISS")
    @patch("rag_pipeline.Groq")
    @patch("rag_pipeline.HuggingFaceEmbeddings")
    def test_seed_data_creates_correct_number_of_documents(
        self, mock_embeddings, mock_groq, mock_faiss
    ):
        from rag_pipeline import RAGPipeline

        pipeline = RAGPipeline()
        data = [
            {"text": "Test content 1", "source": "Act 1"},
            {"text": "Test content 2", "source": "Act 2"},
            {"text": "Test content 3", "source": "Act 3"},
        ]

        mock_faiss.from_documents.return_value = MagicMock()
        pipeline.seed_data(data)

        docs = mock_faiss.from_documents.call_args[0][0]
        assert len(docs) == 3


class TestRAGPipelineQuery:
    @patch("rag_pipeline.FAISS")
    @patch("rag_pipeline.Groq")
    @patch("rag_pipeline.HuggingFaceEmbeddings")
    def test_query_returns_not_initialized_when_no_store(
        self, mock_embeddings, mock_groq, mock_faiss
    ):
        from rag_pipeline import RAGPipeline

        pipeline = RAGPipeline()
        pipeline.vector_store = None

        with patch.object(pipeline, "load_index"):
            result = pipeline.query("test question", "en")

        assert result["answer"] == "System not initialized."
        assert result["sources"] == []
        assert result["confidence"] == "low"

    @patch("rag_pipeline.Groq")
    @patch("rag_pipeline.HuggingFaceEmbeddings")
    def test_query_returns_high_confidence_with_docs(
        self, mock_embeddings, mock_groq
    ):
        from rag_pipeline import RAGPipeline

        pipeline = RAGPipeline()

        mock_doc = MagicMock()
        mock_doc.page_content = "Section 34: minimum wage"
        mock_doc.metadata = {"source": "Labour Act 2017"}

        mock_vs = MagicMock()
        mock_vs.similarity_search.return_value = [mock_doc]
        pipeline.vector_store = mock_vs

        mock_completion = MagicMock()
        mock_completion.choices[0].message.content = "The minimum wage is..."
        pipeline.client.chat.completions.create.return_value = mock_completion

        result = pipeline.query("What is minimum wage?", "en")

        assert result["confidence"] == "high"
        assert len(result["sources"]) == 1
        assert result["sources"][0]["source"] == "Labour Act 2017"

    @patch("rag_pipeline.Groq")
    @patch("rag_pipeline.HuggingFaceEmbeddings")
    def test_query_builds_nepali_prompt_for_ne_language(
        self, mock_embeddings, mock_groq
    ):
        from rag_pipeline import RAGPipeline

        pipeline = RAGPipeline()

        mock_doc = MagicMock()
        mock_doc.page_content = "Some legal text"
        mock_doc.metadata = {"source": "Test"}

        mock_vs = MagicMock()
        mock_vs.similarity_search.return_value = [mock_doc]
        pipeline.vector_store = mock_vs

        mock_completion = MagicMock()
        mock_completion.choices[0].message.content = "उत्तर"
        pipeline.client.chat.completions.create.return_value = mock_completion

        pipeline.query("प्रश्न", "ne")

        call_args = pipeline.client.chat.completions.create.call_args
        system_msg = call_args[1]["messages"][0]["content"]
        assert "Nepali" in system_msg


class TestRAGPipelineIngestPdf:
    @patch("rag_pipeline.fitz")
    @patch("rag_pipeline.FAISS")
    @patch("rag_pipeline.Groq")
    @patch("rag_pipeline.HuggingFaceEmbeddings")
    def test_ingest_pdf_creates_new_store_if_none(
        self, mock_embeddings, mock_groq, mock_faiss, mock_fitz
    ):
        from rag_pipeline import RAGPipeline

        pipeline = RAGPipeline()
        pipeline.vector_store = None

        mock_page = MagicMock()
        mock_page.get_text.return_value = "Legal text on page 1"
        mock_doc = MagicMock()
        mock_doc.__len__ = lambda self: 1
        mock_doc.__getitem__ = lambda self, i: mock_page
        mock_fitz.open.return_value = mock_doc

        mock_new_vs = MagicMock()
        mock_faiss.from_documents.return_value = mock_new_vs

        count = pipeline.ingest_pdf("test.pdf")

        assert count == 1
        mock_faiss.from_documents.assert_called_once()
        mock_new_vs.save_local.assert_called_once_with("faiss_index")

    @patch("rag_pipeline.fitz")
    @patch("rag_pipeline.Groq")
    @patch("rag_pipeline.HuggingFaceEmbeddings")
    def test_ingest_pdf_adds_to_existing_store(
        self, mock_embeddings, mock_groq, mock_fitz
    ):
        from rag_pipeline import RAGPipeline

        pipeline = RAGPipeline()
        mock_vs = MagicMock()
        pipeline.vector_store = mock_vs

        mock_page = MagicMock()
        mock_page.get_text.return_value = "Page text"
        mock_doc = MagicMock()
        mock_doc.__len__ = lambda self: 2
        mock_doc.__getitem__ = lambda self, i: mock_page
        mock_fitz.open.return_value = mock_doc

        count = pipeline.ingest_pdf("test.pdf")

        assert count == 2
        mock_vs.add_documents.assert_called_once()
        mock_vs.save_local.assert_called_once_with("faiss_index")
