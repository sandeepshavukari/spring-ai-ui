export interface ChatSession {
  id: number;
  title: string;
  messageCount: number;
  createdAt: string;
  updatedAt: string;
}

export interface Message {
  id: number;
  sessionId: number;
  role: 'user' | 'assistant';
  content: string;
  fileId?: number;
  mimeType?: string;
  timestamp: string;
}

export interface ChatRequest {
  message: string;
  sessionId?: number;
  fileId?: number;
}
