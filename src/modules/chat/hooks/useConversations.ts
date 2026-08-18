import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query';
import { chatApi } from '../api';
import type { CreateConversationInput } from '../types';

export function useConversations() {
  const qc = useQueryClient();

  const query = useQuery({
    queryKey: ['conversations'],
    queryFn: chatApi.listConversations,
  });

  const create = useMutation({
    mutationFn: (input: CreateConversationInput) => chatApi.createConversation(input),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['conversations'] }),
  });

  const remove = useMutation({
    mutationFn: (id: string) => chatApi.deleteConversation(id),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['conversations'] }),
  });

  const rename = useMutation({
    mutationFn: ({ id, title }: { id: string; title: string }) =>
      chatApi.renameConversation(id, title),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['conversations'] }),
  });

  return { ...query, create, remove, rename };
}
