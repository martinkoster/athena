import { invoke } from '@tauri-apps/api/core';
import type { Conversation, Message, CreateConversationInput } from './types';

export const chatApi = {
  listConversations: () => invoke<Conversation[]>('list_conversations'),
  createConversation: (input: CreateConversationInput) =>
    invoke<Conversation>('create_conversation', { input }),
  getConversation: (id: string) => invoke<Conversation>('get_conversation', { id }),
  deleteConversation: (id: string) => invoke<void>('delete_conversation', { id }),
  renameConversation: (id: string, title: string) =>
    invoke<void>('rename_conversation', { id, title }),
  listMessages: (conversationId: string) =>
    invoke<Message[]>('list_messages', { conversationId }),
  sendMessage: (conversationId: string, content: string) =>
    invoke<void>('send_message', { conversationId, content }),
  abortGeneration: () => invoke<void>('abort_generation'),
};
