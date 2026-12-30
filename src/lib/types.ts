export type SkillId =
  | "chat"
  | "audio-to-text"
  | "text-to-audio"
  | "translate"
  | "image-to-text"
  | "text-to-image"
  | "auto-caption"
  | "pdf-chat";

export interface ProviderStatus {
  groq: boolean;
  gemini: boolean;
  huggingface: boolean;
}

export interface ChatMessage {
  id: string;
  role: "user" | "assistant";
  content: string;
  createdAt: number;
  providerUsed?: string;
}

export interface ChatSession {
  id: string;
  title: string;
  messages: ChatMessage[];
  model: string;
  createdAt: number;
  updatedAt: number;
}

export interface SubtitleSegment {
  id: number;
  start: number;
  end: number;
  text: string;
}
