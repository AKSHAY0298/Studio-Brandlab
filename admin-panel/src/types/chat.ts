import { Timestamp } from 'firebase/firestore'

export interface ChatSessionData {
  userId: string
  title: string
  createdAt: Timestamp
  updatedAt: Timestamp
  lastMessage?: string
  messageCount: number
}

export interface ChatSession extends ChatSessionData {
  id: string
}

export interface ChatMessageData {
  role: 'user' | 'assistant'
  content: string
  createdAt: Timestamp
}

export interface ChatMessage extends ChatMessageData {
  id: string
  sessionId: string
  userId: string
}
