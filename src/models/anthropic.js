import { z } from 'zod';

// Content block schemas
export const ContentBlockText = z.object({
  type: z.literal('text'),
  text: z.string()
});

export const ContentBlockImage = z.object({
  type: z.literal('image'),
  source: z.record(z.any())
});

export const ContentBlockToolUse = z.object({
  type: z.literal('tool_use'),
  id: z.string(),
  name: z.string(),
  input: z.record(z.any())
});

export const ContentBlockToolResult = z.object({
  type: z.literal('tool_result'),
  tool_use_id: z.string(),
  content: z.union([z.string(), z.array(z.any()), z.record(z.any()), z.any()])
});

// System content schema
export const SystemContent = z.object({
  type: z.literal('text'),
  text: z.string()
});

// Message schema
export const Message = z.object({
  role: z.enum(['user', 'assistant']),
  content: z.union([
    z.string(),
    z.array(z.union([ContentBlockText, ContentBlockImage, ContentBlockToolUse, ContentBlockToolResult]))
  ])
});

// Tool schema
export const Tool = z.object({
  name: z.string(),
  description: z.string().optional(),
  input_schema: z.record(z.any())
});

// Thinking config schema
export const ThinkingConfig = z.object({
  enabled: z.boolean().default(true)
});

// Main request schema
export const MessagesRequest = z.object({
  model: z.string(),
  max_tokens: z.number(),
  messages: z.array(Message),
  system: z.union([z.string(), z.array(SystemContent)]).optional(),
  stop_sequences: z.array(z.string()).optional(),
  stream: z.boolean().optional().default(false),
  temperature: z.number().optional().default(1.0),
  top_p: z.number().optional(),
  top_k: z.number().optional(),
  metadata: z.record(z.any()).optional(),
  tools: z.array(Tool).optional(),
  tool_choice: z.record(z.any()).optional(),
  thinking: ThinkingConfig.optional(),
  original_model: z.string().optional()
});

// Token count request schema
export const TokenCountRequest = z.object({
  model: z.string(),
  messages: z.array(Message),
  system: z.union([z.string(), z.array(SystemContent)]).optional(),
  tools: z.array(Tool).optional(),
  thinking: ThinkingConfig.optional(),
  tool_choice: z.record(z.any()).optional(),
  original_model: z.string().optional()
});

// Usage schema
export const Usage = z.object({
  input_tokens: z.number(),
  output_tokens: z.number(),
  cache_creation_input_tokens: z.number().default(0),
  cache_read_input_tokens: z.number().default(0)
});

// Response schema
export const MessagesResponse = z.object({
  id: z.string(),
  model: z.string(),
  role: z.literal('assistant').default('assistant'),
  content: z.array(z.union([ContentBlockText, ContentBlockToolUse])),
  type: z.literal('message').default('message'),
  stop_reason: z.enum(['end_turn', 'max_tokens', 'stop_sequence', 'tool_use']).optional(),
  stop_sequence: z.string().optional(),
  usage: Usage
});

// Token count response schema
export const TokenCountResponse = z.object({
  input_tokens: z.number()
});
