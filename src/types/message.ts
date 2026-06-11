export interface Source {
  text: string;
  source: string;
}

export interface Message {
  role: 'user' | 'ai';
  content: string;
  sources?: Source[];
  confidence?: string;
}
