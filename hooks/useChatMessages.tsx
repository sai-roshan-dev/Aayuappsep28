// useChatMessages.ts - Optimized with better cache management
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import axios, { AxiosResponse } from "axios";
import { useIsFocused } from "@react-navigation/native";
import * as SecureStore from "expo-secure-store";
import { API_ENDPOINTS } from "@/config/api";

// Types matching the API response
type ConversationHistory = {
  user_message: string;
  bot_response: string;
  timestamp: string;
  channel: string;
  mode: string;
  audio_url: string | null;
  _tempId?: string;
};

type UserInfo = {
  full_name: string;
  phone_number: string;
  age: number;
  gender: string;
};

type ConversationResponse = {
  count: number;
  next: string | null;
  previous: string | null;
  results: {
    user: UserInfo;
    conversation_history: ConversationHistory[];
  };
};

type ChatResponse = {
  phone_number: string;
  response: string;
};

// Fetch messages from server with Token auth
const fetchMessages = async (): Promise<ConversationHistory[]> => {
  const token = await SecureStore.getItemAsync("token");
  if (!token) {
    return [];
  }

  let allMessages: ConversationHistory[] = [];
  let nextUrl: string | null = API_ENDPOINTS.CONVERSATION_HISTORY;

  try {
    while (nextUrl) {
      const response: AxiosResponse<ConversationResponse> = await axios.get<ConversationResponse>(
        nextUrl,
        {
          headers: {
            Authorization: `Token ${token}`,
          },
        }
      );
      
      const mappedMessages = (response.data.results.conversation_history || []).map((msg: any) => ({
        user_message: msg.transcript?.user_message || "",
        bot_response: msg.transcript?.bot_response || "",
        timestamp: msg.timestamp,
        channel: msg.channel,
        mode: msg.mode,
        audio_url: msg.audio_url,
      }));
      
      allMessages = allMessages.concat(mappedMessages);
      nextUrl = response.data.next;
    }
    return allMessages;
  } catch (error) {
    console.error('Error fetching messages:', error);
    return [];
  }
};

// React Query hook to fetch messages
export function useMessages() {
  const isFocused = useIsFocused();

  return useQuery({
    queryKey: ["messages"],
    queryFn: fetchMessages,
    enabled: isFocused,
    refetchInterval: isFocused ? 5000 : false, // Increased to 5s for better performance
    retry: 1,
    staleTime: 3000, // Data fresh for 3 seconds
    refetchOnWindowFocus: false, // Prevent unnecessary refetches
  });
}

// Send message to server
const postChatMessage = async (newChatMessage: string): Promise<ChatResponse> => {
  const token = await SecureStore.getItemAsync("token");
  if (!token) {
    throw new Error("No authentication token found");
  }

  const response = await axios.post<ChatResponse>(
    API_ENDPOINTS.CHAT,
    {
      message: newChatMessage,
    },
    {
      headers: {
        "Content-Type": "application/json",
        Authorization: `Token ${token}`,
      },
    }
  );

  return response.data;
};

// 🚀 Optimized mutation with instant UI updates
export function useAddChatMessage() {
  const queryClient = useQueryClient();

  return useMutation({
    mutationFn: postChatMessage,

    // 🎯 INSTANT UPDATE - runs BEFORE server request
    onMutate: async (newMessage: string) => {
      const tempId = `temp-${Date.now()}-${Math.random()}`;

      // Cancel outgoing refetches
      await queryClient.cancelQueries({ queryKey: ["messages"] });

      // Snapshot for rollback
      const previousMessages = queryClient.getQueryData<ConversationHistory[]>(["messages"]);

      // 🚀 Optimistically add message IMMEDIATELY
      queryClient.setQueryData<ConversationHistory[]>(["messages"], (old = []) => {
        const optimisticMessage: ConversationHistory = {
          user_message: newMessage,
          bot_response: "Typing...",
          timestamp: new Date().toISOString(),
          channel: "app",
          mode: "text",
          audio_url: null,
          _tempId: tempId,
        };

        return [...old, optimisticMessage];
      });

      return { previousMessages, tempId };
    },

    // Rollback on error
    onError: (err, newMessage, context) => {
      console.error('Failed to send message:', err);
      
      if (context?.previousMessages) {
        queryClient.setQueryData(["messages"], context.previousMessages);
      }
    },

    // 🎯 Update with real server response
    onSuccess: (serverResponse, variables, context) => {
      queryClient.setQueryData<ConversationHistory[]>(["messages"], (old = []) => {
        if (!old) return [];

        // Find and replace optimistic message
        const optimisticIndex = old.findIndex(msg => msg._tempId === context?.tempId);
        
        if (optimisticIndex !== -1) {
          const updated = [...old];
          updated[optimisticIndex] = {
            user_message: variables,
            bot_response: serverResponse.response,
            timestamp: new Date().toISOString(),
            channel: "app",
            mode: "text",
            audio_url: null,
          };
          return updated;
        }

        // Fallback: append if not found
        return [...old, {
          user_message: variables,
          bot_response: serverResponse.response,
          timestamp: new Date().toISOString(),
          channel: "app",
          mode: "text",
          audio_url: null,
        }];
      });
    },

    // Refetch after mutation settles
    onSettled: () => {
      // Invalidate to sync with server (non-blocking)
      queryClient.invalidateQueries({ queryKey: ["messages"] });
    },
  });
}