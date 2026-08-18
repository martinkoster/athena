import { useQuery } from '@tanstack/react-query';
import { chatApi } from '../api';

export function useMessages(conversationId: string | undefined) {
  return useQuery({
    queryKey: ['messages', conversationId],
    queryFn: () => chatApi.listMessages(conversationId!),
    enabled: !!conversationId,
  });
}
