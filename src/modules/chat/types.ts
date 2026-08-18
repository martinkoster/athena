export interface Conversation {
  id: string;
  title: string;
  model_id: string;
  system_prompt: string;
  created_at: string;
  updated_at: string;
}

export interface Message {
  id: string;
  conversation_id: string;
  role: 'user' | 'assistant';
  content: string;
  created_at: string;
}

export interface CreateConversationInput {
  model_id: string;
  system_prompt?: string;
}
