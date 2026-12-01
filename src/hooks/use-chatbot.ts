import { useState, useRef, useEffect, useCallback } from 'react';
import { createClient } from '@supabase/supabase-js';
import { v4 as uuidv4 } from 'uuid';
import { IEveAction } from '../helpers/interfaces';

const supabaseUrl = process.env.GATSBY_SUPABASE_URL!;
const supabaseKey = process.env.GATSBY_SUPABASE_ANON_KEY!;
const supabase = createClient(supabaseUrl, supabaseKey);
export interface IChatMessage {
  role: 'assistant' | 'user';
  content: string;
  timestamp: Date;
  actions?: IEveAction[];
}

interface ICachedItem {
  text: string;
  timestamp: number;
  actions?: IEveAction[];
}

interface IChatHistoryEntry {
  query: string;
  response: string;
  timestamp: string;
}

const CACHE_TTL_MS = 24 * 60 * 60 * 1000;
const CLIENT_CACHE_VERSION = 'rag-inline-links-v5';

// The edge function reports its own failures as ordinary text.
const FAILURE = /^Something went wrong/;
export const EMAIL_PATTERN = /[\w.+-]+@[\w-]+(?:\.[\w-]+)+/;

export interface IEveReply {
  text: string;
  failed: boolean;
}

const SILENCE_MS = 30 * 1000;

// Failures shouldn't stick for a day, and addresses shouldn't be left on the visitor's machine.
const isCacheable = (text: string) => Boolean(text) && !FAILURE.test(text) && !EMAIL_PATTERN.test(text);

function cacheKeyFor(query: string) {
  return `${CLIENT_CACHE_VERSION}:${query.toLowerCase()}`;
}

export function useChatbot() {
  const [messages, setMessages] = useState<IChatMessage[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [isTyping, setIsTyping] = useState(false);
  const [sessionId, setSessionId] = useState('');
  const [initialized, setInitialized] = useState(false);
  const isTypingRef = useRef(false);
  const [localCache, setLocalCache] = useState<Record<string, ICachedItem>>({});
  const currentResponseRef = useRef('');
  const currentActionsRef = useRef<IEveAction[]>([]);

  const clearSession = () => {
    localStorage.removeItem('chatSessionId');
    localStorage.removeItem('chatCache');
  setMessages([]);
  setLocalCache({});
  const newId = uuidv4();
  localStorage.setItem('chatSessionId', newId);
  setSessionId(newId);
  setInitialized(true);
};

  const buildMessage = (
    text: string,
    role: 'assistant' | 'user',
    time: Date = new Date(),
    actions?: IEveAction[],
  ): IChatMessage => ({
    role,
    content: text,
    timestamp: time,
    actions,
  });

  const loadSessionHistory = useCallback(async (sid: string) => {
    try {
      const { data, error } = await supabase
        .from('chat_sessions')
        .select('data')
        .eq('id', sid)
        .maybeSingle();

      if (error || !data) {
        setInitialized(true);
        return;
      }

      const history = data?.data?.history || [];
      const restored: IChatMessage[] = history.flatMap(
        ({ query, response, timestamp }: IChatHistoryEntry) => {
          const time = new Date(timestamp);
          return [buildMessage(query, 'user', time), buildMessage(response, 'assistant', time)];
        },
      );

      // A question asked before history arrives must not be overwritten.
      setMessages((prev) => (prev.length > 0 ? prev : restored));
      setInitialized(true);
    } catch {
      setInitialized(true);
    }
  }, []);

  useEffect(() => {
    isTypingRef.current = isTyping;
  }, [isTyping]);

  useEffect(() => {
    const storedSession = localStorage.getItem('chatSessionId');
    const newSessionId = storedSession || uuidv4();
    if (!storedSession) localStorage.setItem('chatSessionId', newSessionId);
    setSessionId(newSessionId);

    const storedCache = localStorage.getItem('chatCache');
    if (storedCache) {
      try {
        const parsed = JSON.parse(storedCache);
        const now = Date.now();
        const freshCache: Record<string, ICachedItem> = {};
        Object.entries(parsed).forEach(([key, value]: [string, unknown]) => {
          const cachedItem = value as ICachedItem;
          if (now - cachedItem.timestamp < CACHE_TTL_MS) {
            freshCache[key] = cachedItem;
          }
        });
        setLocalCache(freshCache);
        localStorage.setItem('chatCache', JSON.stringify(freshCache));
      } catch {
        localStorage.removeItem('chatCache');
      }
    }
  }, []);

  useEffect(() => {
    if (sessionId && !initialized) {
      loadSessionHistory(sessionId);
    }
  }, [sessionId, initialized, loadSessionHistory]);

  const attachActionsToLastAssistant = useCallback((actions: IEveAction[]) => {
    if (!actions.length) return;
    setMessages((prev) => {
      const last = prev[prev.length - 1];
      if (!last || last.role !== 'assistant') return prev;
      return [...prev.slice(0, -1), { ...last, actions }];
    });
  }, []);

  const upsertStreamingAssistant = useCallback((content: string, replace = false) => {
    if (replace) {
      currentResponseRef.current = content;
    } else {
      currentResponseRef.current += content;
    }

    const nextContent = currentResponseRef.current;

    setMessages((prev) => {
      const last = prev[prev.length - 1];
      if (last?.role === 'assistant') {
        return [...prev.slice(0, -1), { ...last, content: nextContent }];
      }
      return [...prev, buildMessage(nextContent, 'assistant')];
    });
  }, []);

  const processQuery = useCallback(
    async (userInput: string): Promise<IEveReply | null> => {
      if (!userInput.trim() || isLoading || isTypingRef.current) return null;

      setMessages((prev) => [...prev, buildMessage(userInput, 'user')]);
      setIsLoading(true);
      setIsTyping(false);
      isTypingRef.current = false;
      currentResponseRef.current = '';
      currentActionsRef.current = [];

      let controller: AbortController | null = null;
      let silence = 0;
      const listen = () => {
        window.clearTimeout(silence);
        silence = window.setTimeout(() => controller?.abort(), SILENCE_MS);
      };

      try {
        const cacheKey = cacheKeyFor(userInput);
        const cached = localCache[cacheKey];
        if (cached && Date.now() - cached.timestamp < CACHE_TTL_MS) {
          setMessages((prev) => [
            ...prev,
            buildMessage(cached.text, 'assistant', new Date(), cached.actions),
          ]);
          return { text: cached.text, failed: false };
        }

        // Give up after a stretch of silence, so nobody waits forever.
        controller = new AbortController();
        listen();

        const apiUrl = `${supabaseUrl}/functions/v1/chats`;
        const response = await fetch(apiUrl, {
          method: 'POST',
          signal: controller.signal,
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${supabaseKey}`,
            Accept: 'text/event-stream',
          },
          body: JSON.stringify({ query: userInput, sessionId }),
        });

        if (!response.ok || !response.body) {
          let errorBody = 'Failed to get response';
          try {
            const errorJson = await response.json();
            errorBody = errorJson.message || JSON.stringify(errorJson);
          } catch {
            /* ignore */
          }
          throw new Error(`API Error (${response.status}): ${errorBody}`);
        }

        const reader = response.body.getReader();
        const decoder = new TextDecoder('utf-8');
        let buffer = '';
        let receivedText = false;

        // Headers arrived — keep "thinking" until the first text token, then stream
        setIsTyping(true);

        const flushSseLine = (rawLine: string) => {
          const line = rawLine.trim();
          if (!line || !line.startsWith('data:')) return;

          try {
            const payload = JSON.parse(line.replace(/^data:\s*/, ''));

            if (payload.isCached && payload.text) {
              currentResponseRef.current = payload.text;
              if (payload.actions) currentActionsRef.current = payload.actions;

              setMessages((prev) => [
                ...prev,
                buildMessage(payload.text, 'assistant', new Date(), payload.actions),
              ]);
              receivedText = true;
              setIsLoading(false);
              setIsTyping(false);

              if (!isCacheable(payload.text)) return;
              setLocalCache((prev) => {
                const updated = {
                  ...prev,
                  [cacheKey]: {
                    text: payload.text,
                    timestamp: Date.now(),
                    actions: payload.actions,
                  },
                };
                localStorage.setItem('chatCache', JSON.stringify(updated));
                return updated;
              });
              return;
            }

            if (payload.actions && !payload.text) {
              currentActionsRef.current = payload.actions;
              setMessages((prev) => {
                const last = prev[prev.length - 1];
                if (last?.role === 'assistant') {
                  return [...prev.slice(0, -1), { ...last, actions: payload.actions }];
                }
                return [...prev, buildMessage('', 'assistant', new Date(), payload.actions)];
              });
              return;
            }

            if (payload.text) {
              if (!receivedText) {
                receivedText = true;
                setIsLoading(false);
              }

              upsertStreamingAssistant(payload.text, Boolean(payload.replace));
            }
          } catch {
            /* skip malformed SSE frames */
          }
        };

        // eslint-disable-next-line no-constant-condition
        while (true) {
          const { value, done } = await reader.read();
          listen();
          if (done) break;

          buffer += decoder.decode(value, { stream: true });

          // SSE frames are separated by blank lines; also split on single newlines for our flat frames
          const parts = buffer.split('\n');
          buffer = parts.pop() || '';

          for (const part of parts) {
            flushSseLine(part);
          }
        }

        if (buffer.trim()) {
          flushSseLine(buffer);
        }

        if (currentActionsRef.current.length) {
          attachActionsToLastAssistant(currentActionsRef.current);
        }

        const text = currentResponseRef.current;
        if (isCacheable(text)) {
          setLocalCache((prev) => {
            const updated = {
              ...prev,
              [cacheKey]: {
                text,
                timestamp: Date.now(),
                actions: currentActionsRef.current,
              },
            };
            localStorage.setItem('chatCache', JSON.stringify(updated));
            return updated;
          });
        }
        return { text, failed: !text || FAILURE.test(text) };
      } catch {
        const text = 'Something went wrong. Please try again later.';
        setMessages((prev) => [...prev, buildMessage(text, 'assistant')]);
        return { text, failed: true };
      } finally {
        window.clearTimeout(silence);
        setIsTyping(false);
        setIsLoading(false);
      }
    },
    [isLoading, localCache, sessionId, attachActionsToLastAssistant, upsertStreamingAssistant],
  );

  const sendMessage = useCallback(
    (text: string) => processQuery(text),
    [processQuery],
  );

  return {
    messages,
    isLoading,
    isTyping,
    sendMessage,
    clearSession,
  };
}

export default useChatbot;
