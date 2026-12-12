import { useEffect, useRef, useState } from 'react';
import { Button } from '@/components/ui/button';
import * as chatApi from '@/api/chat';
import { useAuth } from '@/context/useAuth';

const MAX_TURNS = 30;
const MAX_CHARS = 4000;

const SUGGESTIONS = {
  patient: [
    'I have a sore throat and mild fever. Which doctor should I see?',
    'Find me a cardiologist in Ahmedabad',
    'What appointments do I have coming up?',
    'Is Dr. Patel free this week?',
  ],
  doctor: [
    'What appointments do I have today?',
    'Which requests are still waiting on me?',
    'Show my appointments for this week',
    'Mark my last appointment as completed',
  ],
};

const Assistant = () => {
  const { user } = useAuth();
  const suggestions = SUGGESTIONS[user?.role] ?? SUGGESTIONS.patient;

  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [pending, setPending] = useState(false);
  const [error, setError] = useState('');

  const endRef = useRef(null);

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth', block: 'end' });
  }, [messages, pending]);

  const send = async (text, base = messages) => {
    const content = text.trim();
    if (!content || pending) return;

    const next = [...base, { role: 'user', content }];
    setMessages(next);
    setInput('');
    setError('');
    setPending(true);

    try {
      const data = await chatApi.send(next.slice(-MAX_TURNS));
      setMessages([
        ...next,
        {
          role: 'assistant',
          content: data.message ?? 'Sorry, I could not come up with an answer for that.',
        },
      ]);
    } catch (err) {
      setError(err.message);
    } finally {
      setPending(false);
    }
  };

  const retry = () => {
    const lastUser = [...messages].reverse().find((m) => m.role === 'user');
    if (!lastUser) return;

    send(lastUser.content, messages.slice(0, -1));
  };

  const onKeyDown = (event) => {
    if (event.key === 'Enter' && !event.shiftKey) {
      event.preventDefault();
      send(input);
    }
  };

  return (
    <div className="flex h-[72svh] flex-col md:h-[calc(100svh-8rem)]">
      <header className="mb-5 flex shrink-0 items-start justify-between gap-4">
        <div>
          <h1 className="text-2xl font-semibold tracking-[-0.02em]">Assistant</h1>
          <p className="mt-1 text-sm text-muted-foreground">
            Describe your symptoms, or ask about doctors and your appointments.
          </p>
        </div>

        {messages.length > 0 && (
          <Button
            variant="ghost"
            className="h-9 shrink-0 rounded-lg px-3 text-sm"
            onClick={() => {
              setMessages([]);
              setError('');
            }}
          >
            New chat
          </Button>
        )}
      </header>

      <div className="min-h-0 flex-1 overflow-y-auto rounded-xl border border-border bg-card p-5">
        {messages.length === 0 && !pending && (
          <div className="flex h-full flex-col items-center justify-center text-center">
            <p className="font-semibold">What can I help you with?</p>
            <p className="mx-auto mt-1.5 max-w-sm text-sm leading-relaxed text-muted-foreground">
              {user?.role === 'doctor'
                ? 'I can read your appointments and update their status for you.'
                : 'I can suggest which specialist fits your symptoms, search real doctors, and read your own appointments.'}
            </p>

            <div className="mt-6 flex max-w-xl flex-wrap justify-center gap-2">
              {suggestions.map((suggestion) => (
                <button
                  key={suggestion}
                  type="button"
                  onClick={() => send(suggestion)}
                  className="rounded-lg border border-border px-3 py-2 text-left text-sm text-muted-foreground transition-colors hover:bg-muted hover:text-foreground"
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-4">
          {messages.map((message, index) => (
            <div
              key={index}
              className={`flex ${message.role === 'user' ? 'justify-end' : 'justify-start'}`}
            >
              <div
                className={`max-w-[85%] rounded-xl px-4 py-3 text-sm leading-relaxed sm:max-w-[70%] ${
                  message.role === 'user'
                    ? 'bg-primary/20 text-foreground'
                    : 'bg-muted text-foreground'
                }`}
              >
                <p className="whitespace-pre-wrap">{message.content}</p>
              </div>
            </div>
          ))}

          {pending && (
            <div className="flex justify-start">
              <div className="rounded-xl bg-muted px-4 py-3 text-sm text-muted-foreground">
                Thinking...
              </div>
            </div>
          )}

          {error && (
            <div className="flex items-center justify-between gap-3 rounded-xl border border-destructive/30 bg-destructive/10 px-4 py-3 text-sm text-destructive">
              <span>{error}</span>
              <Button
                variant="outline"
                className="h-8 shrink-0 rounded-lg px-3 text-xs"
                onClick={retry}
              >
                Retry
              </Button>
            </div>
          )}

          {/* scroll anchor */}
          <div ref={endRef} />
        </div>
      </div>

      <div className="mt-4 shrink-0">
        <div className="flex items-end gap-2">
          <textarea
            value={input}
            onChange={(event) => setInput(event.target.value)}
            onKeyDown={onKeyDown}
            rows={2}
            maxLength={MAX_CHARS}
            placeholder={user?.role === 'doctor' ? 'Ask about your schedule...' : 'Describe your symptoms...'}
            className="min-h-11 w-full resize-none rounded-lg border border-input bg-background px-4 py-3 text-sm outline-none transition-colors placeholder:text-muted-foreground/70 focus-visible:border-ring focus-visible:ring-3 focus-visible:ring-ring/40"
          />
          <Button
            className="h-[3.25rem] shrink-0 rounded-lg px-6"
            disabled={!input.trim() || pending}
            onClick={() => send(input)}
          >
            Send
          </Button>
        </div>

        <p className="mt-2 text-xs text-muted-foreground">
          General guidance only, not a diagnosis. For anything urgent, see a doctor.
        </p>
      </div>
    </div>
  );
};

export default Assistant;
