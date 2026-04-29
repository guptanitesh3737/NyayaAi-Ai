import os
from langchain.vectorstores import FAISS
from langchain.embeddings import HuggingFaceEmbeddings
from langchain.docstore.document import Document
from groq import Groq
import fitz  # PyMuPDF

class RAGPipeline:
    def __init__(self):
        self.embeddings = HuggingFaceEmbeddings(model_name="paraphrase-multilingual-MiniLM-L12-v2")
        self.vector_store = None
        self.client = Groq(api_key=os.getenv("GROQ_API_KEY"))

    def seed_data(self, data_list):
        docs = [Document(page_content=d["text"], metadata={"source": d["source"]}) for d in data_list]
        self.vector_store = FAISS.from_documents(docs, self.embeddings)
        self.vector_store.save_local("faiss_index")

    def load_index(self):
        if os.path.exists("faiss_index"):
            self.vector_store = FAISS.load_local("faiss_index", self.embeddings)

    def query(self, question, language):
        if not self.vector_store:
            self.load_index()
        
        if not self.vector_store:
            return {"answer": "System not initialized.", "sources": [], "confidence": "low"}

        # Retrieve
        docs = self.vector_store.similarity_search(question, k=5)
        context = "\n\n".join([f"[Source: {d.metadata['source']}] {d.page_content}" for d in docs])

        # Generate
        system_prompt = f"""You are Nyaya AI, a bilingual legal assistant for Nepal. 
Base your answer ONLY on the provided legal context below.
Respond in {'Nepali' if language == 'ne' else 'English'}.
Context:
{context}"""

        completion = self.client.chat.completions.create(
            model="llama3-70b-8192",
            messages=[
                {"role": "system", "content": system_prompt},
                {"role": "user", "content": question}
            ],
            temperature=0.1
        )
        
        answer = completion.choices[0].message.content
        return {
            "answer": answer,
            "sources": [{"text": d.page_content, "source": d.metadata["source"]} for d in docs],
            "confidence": "high" if len(docs) > 0 else "low"
        }

    def ingest_pdf(self, file_path):
        doc = fitz.open(file_path)
        chunks = []
        for page_num in range(len(doc)):
            text = doc[page_num].get_text()
            chunks.append(Document(page_content=text, metadata={"source": file_path, "page": page_num + 1}))
        
        if self.vector_store:
            self.vector_store.add_documents(chunks)
        else:
            self.vector_store = FAISS.from_documents(chunks, self.embeddings)
        
        self.vector_store.save_local("faiss_index")
        return len(chunks)
