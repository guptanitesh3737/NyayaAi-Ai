import axios from 'axios';
import type { Message } from '../types/message';

export interface QueryParams {
  question: string;
  language: string;
  category: string;
}

export interface QueryResult {
  answer: string;
  sources: { text: string; source: string }[];
  confidence: string;
}

export interface IngestResult {
  chunks_indexed: number;
}

export async function queryLegal(params: QueryParams): Promise<Message> {
  const response = await axios.post<QueryResult>('/api/query', params);
  return {
    role: 'ai',
    content: response.data.answer,
    sources: response.data.sources,
    confidence: response.data.confidence,
  };
}

export async function ingestDocument(file: File): Promise<IngestResult> {
  const formData = new FormData();
  formData.append('file', file);
  const response = await axios.post<IngestResult>('/api/ingest', formData, {
    headers: { 'Content-Type': 'multipart/form-data' },
  });
  return response.data;
}
