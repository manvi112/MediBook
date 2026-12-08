import { z } from 'zod';

// The chat is stateless: the client sends the whole history back each time.
// Only 'user' and 'assistant' turns are accepted, so a caller cannot smuggle
// in a fake 'system' or 'tool' message to steer the assistant.
export const chatSchema = z.object({
  messages: z
    .array(
      z.object({
        role: z.enum(['user', 'assistant']),
        content: z.string().trim().min(1, 'Message cannot be empty').max(4000),
      })
    )
    .min(1, 'Messages are required')
    .max(30, 'Conversation is too long'),
});
