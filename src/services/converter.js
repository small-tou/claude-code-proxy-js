import { v4 as uuidv4 } from 'uuid';
import { logger } from '../utils/logger.js';

/**
 * Convert Anthropic API request format to LiteLLM format (OpenAI-compatible)
 * @param {Object} anthropicRequest - The Anthropic format request
 * @returns {Object} - LiteLLM format request
 */
export function convertAnthropicToLiteLLM(anthropicRequest) {
  const messages = [];
  
  // Add system message if present
  if (anthropicRequest.system) {
    if (typeof anthropicRequest.system === 'string') {
      messages.push({ role: 'system', content: anthropicRequest.system });
    } else if (Array.isArray(anthropicRequest.system)) {
      let systemText = '';
      for (const block of anthropicRequest.system) {
        if (block.type === 'text') {
          systemText += block.text + '\n\n';
        }
      }
      if (systemText) {
        messages.push({ role: 'system', content: systemText.trim() });
      }
    }
  }
  
  // Add conversation messages
  for (const msg of anthropicRequest.messages) {
    const content = msg.content;
    
    if (typeof content === 'string') {
      messages.push({ role: msg.role, content });
    } else if (Array.isArray(content)) {
      // Handle tool_result in user messages specially
      if (msg.role === 'user' && content.some(block => block.type === 'tool_result')) {
        let textContent = '';
        
        for (const block of content) {
          if (block.type === 'text') {
            textContent += block.text + '\n';
          } else if (block.type === 'tool_result') {
            const toolId = block.tool_use_id || '';
            const resultContent = parseToolResultContent(block.content);
            textContent += `Tool result for ${toolId}:\n${resultContent}\n`;
          }
        }
        
        messages.push({ role: 'user', content: textContent.trim() });
      } else {
        // Regular handling for other message types
        const processedContent = [];
        
        for (const block of content) {
          if (block.type === 'text') {
            processedContent.push({ type: 'text', text: block.text });
          } else if (block.type === 'image') {
            processedContent.push({ type: 'image', source: block.source });
          } else if (block.type === 'tool_use') {
            processedContent.push({
              type: 'tool_use',
              id: block.id,
              name: block.name,
              input: block.input
            });
          } else if (block.type === 'tool_result') {
            processedContent.push({
              type: 'tool_result',
              tool_use_id: block.tool_use_id,
              content: Array.isArray(block.content) ? block.content : [{ type: 'text', text: String(block.content) }]
            });
          }
        }
        
        messages.push({ role: msg.role, content: processedContent });
      }
    }
  }
  
  // Cap max_tokens for OpenAI/Gemini models
  let maxTokens = anthropicRequest.max_tokens;
  if (anthropicRequest.model.startsWith('openai/') || anthropicRequest.model.startsWith('gemini/')) {
    maxTokens = Math.min(maxTokens, 16384);
    logger.debug(`Capping max_tokens to 16384 for OpenAI/Gemini model (original: ${anthropicRequest.max_tokens})`);
  }
  
  // Create LiteLLM request (compatible with litellm npm package)
  const litellmRequest = {
    model: anthropicRequest.model,
    messages,
    max_tokens: maxTokens,
    temperature: anthropicRequest.temperature || 1.0,
    stream: anthropicRequest.stream || false
  };
  
  // Add optional parameters
  if (anthropicRequest.stop_sequences) {
    litellmRequest.stop = anthropicRequest.stop_sequences;
  }
  
  if (anthropicRequest.top_p) {
    litellmRequest.top_p = anthropicRequest.top_p;
  }
  
  if (anthropicRequest.top_k) {
    litellmRequest.top_k = anthropicRequest.top_k;
  }
  
  // Only include thinking for Anthropic models
  if (anthropicRequest.thinking && anthropicRequest.model.startsWith('anthropic/')) {
    litellmRequest.thinking = anthropicRequest.thinking;
  }
  
  // Convert tools to OpenAI format
  if (anthropicRequest.tools) {
    const openaiTools = [];
    const isGeminiModel = anthropicRequest.model.startsWith('gemini/');
    
    for (const tool of anthropicRequest.tools) {
      let inputSchema = tool.input_schema;
      
      // Clean schema for Gemini models
      if (isGeminiModel) {
        logger.debug(`Cleaning schema for Gemini tool: ${tool.name}`);
        inputSchema = cleanGeminiSchema(inputSchema);
      }
      
      openaiTools.push({
        type: 'function',
        function: {
          name: tool.name,
          description: tool.description || '',
          parameters: inputSchema
        }
      });
    }
    
    litellmRequest.tools = openaiTools;
  }
  
  // Convert tool_choice to OpenAI format
  if (anthropicRequest.tool_choice) {
    const toolChoice = anthropicRequest.tool_choice;
    
    if (toolChoice.type === 'auto') {
      litellmRequest.tool_choice = 'auto';
    } else if (toolChoice.type === 'any') {
      litellmRequest.tool_choice = 'any';
    } else if (toolChoice.type === 'tool' && toolChoice.name) {
      litellmRequest.tool_choice = {
        type: 'function',
        function: { name: toolChoice.name }
      };
    } else {
      litellmRequest.tool_choice = 'auto';
    }
  }
  
  return litellmRequest;
}

/**
 * Convert LiteLLM (OpenAI format) response to Anthropic API response format
 * @param {Object} litellmResponse - The LiteLLM response
 * @param {Object} originalRequest - The original Anthropic request
 * @returns {Object} - Anthropic format response
 */
export function convertLiteLLMToAnthropic(litellmResponse, originalRequest) {
  try {
    // Extract response data
    const choice = litellmResponse.choices?.[0];
    const message = choice?.message || {};
    const contentText = message.content || '';
    const toolCalls = message.tool_calls;
    const finishReason = choice?.finish_reason || 'stop';
    const usage = litellmResponse.usage || {};
    const responseId = litellmResponse.id || `msg_${uuidv4()}`;
    
    // Check if this is a Claude model (supports content blocks)
    let cleanModel = originalRequest.model;
    if (cleanModel.startsWith('anthropic/')) {
      cleanModel = cleanModel.substring(10);
    } else if (cleanModel.startsWith('openai/')) {
      cleanModel = cleanModel.substring(7);
    }
    
    const isClaudeModel = cleanModel.startsWith('claude-');
    
    // Create content list
    const content = [];
    
    // Add text content if present
    if (contentText) {
      content.push({ type: 'text', text: contentText });
    }
    
    // Add tool calls if present
    if (toolCalls && isClaudeModel) {
      logger.debug(`Processing tool calls: ${JSON.stringify(toolCalls)}`);
      
      for (const toolCall of toolCalls) {
        const func = toolCall.function;
        const toolId = toolCall.id || `tool_${uuidv4()}`;
        const name = func.name || '';
        let input = func.arguments || '{}';
        
        // Parse arguments if they're a string
        if (typeof input === 'string') {
          try {
            input = JSON.parse(input);
          } catch (e) {
            logger.warn(`Failed to parse tool arguments: ${input}`);
            input = { raw: input };
          }
        }
        
        content.push({
          type: 'tool_use',
          id: toolId,
          name,
          input
        });
      }
    } else if (toolCalls && !isClaudeModel) {
      // For non-Claude models, convert tool calls to text
      logger.debug(`Converting tool calls to text for non-Claude model: ${cleanModel}`);
      
      let toolText = '\n\nTool usage:\n';
      for (const toolCall of toolCalls) {
        const func = toolCall.function;
        const name = func.name || '';
        let args = func.arguments || '{}';
        
        if (typeof args === 'string') {
          try {
            const argsObj = JSON.parse(args);
            args = JSON.stringify(argsObj, null, 2);
          } catch (e) {
            // Keep as string if parsing fails
          }
        } else {
          args = JSON.stringify(args, null, 2);
        }
        
        toolText += `Tool: ${name}\nArguments: ${args}\n\n`;
      }
      
      if (content.length > 0 && content[0].type === 'text') {
        content[0].text += toolText;
      } else {
        content.push({ type: 'text', text: toolText });
      }
    }
    
    // Ensure content is never empty
    if (content.length === 0) {
      content.push({ type: 'text', text: '' });
    }
    
    // Map finish reason to stop reason
    let stopReason = 'end_turn';
    if (finishReason === 'length') {
      stopReason = 'max_tokens';
    } else if (finishReason === 'tool_calls') {
      stopReason = 'tool_use';
    }
    
    // Create Anthropic response
    return {
      id: responseId,
      model: originalRequest.model,
      role: 'assistant',
      content,
      type: 'message',
      stop_reason: stopReason,
      stop_sequence: null,
      usage: {
        input_tokens: usage.prompt_tokens || 0,
        output_tokens: usage.completion_tokens || 0,
        cache_creation_input_tokens: 0,
        cache_read_input_tokens: 0
      }
    };
  } catch (error) {
    logger.error('Error converting response:', error);
    
    // Return fallback response
    return {
      id: `msg_${uuidv4()}`,
      model: originalRequest.model,
      role: 'assistant',
      content: [{ type: 'text', text: `Error converting response: ${error.message}` }],
      type: 'message',
      stop_reason: 'end_turn',
      stop_sequence: null,
      usage: {
        input_tokens: 0,
        output_tokens: 0,
        cache_creation_input_tokens: 0,
        cache_read_input_tokens: 0
      }
    };
  }
}

/**
 * Parse tool result content into a string
 * @param {any} content - The tool result content
 * @returns {string} - Parsed content as string
 */
function parseToolResultContent(content) {
  if (!content) return 'No content provided';
  
  if (typeof content === 'string') return content;
  
  if (Array.isArray(content)) {
    let result = '';
    for (const item of content) {
      if (item?.type === 'text') {
        result += item.text + '\n';
      } else if (typeof item === 'string') {
        result += item + '\n';
      } else {
        try {
          result += JSON.stringify(item) + '\n';
        } catch {
          result += String(item) + '\n';
        }
      }
    }
    return result.trim();
  }
  
  if (typeof content === 'object') {
    if (content.type === 'text') {
      return content.text || '';
    }
    try {
      return JSON.stringify(content);
    } catch {
      return String(content);
    }
  }
  
  return String(content);
}

/**
 * Clean Gemini schema by removing unsupported fields
 * @param {Object} schema - The JSON schema
 * @returns {Object} - Cleaned schema
 */
function cleanGeminiSchema(schema) {
  if (typeof schema !== 'object' || schema === null) {
    return schema;
  }
  
  if (Array.isArray(schema)) {
    return schema.map(cleanGeminiSchema);
  }
  
  const cleaned = { ...schema };
  
  // Remove unsupported fields
  delete cleaned.additionalProperties;
  delete cleaned.default;
  
  // Handle string format restrictions
  if (cleaned.type === 'string' && cleaned.format) {
    const allowedFormats = new Set(['enum', 'date-time']);
    if (!allowedFormats.has(cleaned.format)) {
      logger.debug(`Removing unsupported format '${cleaned.format}' for string type in Gemini schema`);
      delete cleaned.format;
    }
  }
  
  // Recursively clean nested objects
  for (const [key, value] of Object.entries(cleaned)) {
    cleaned[key] = cleanGeminiSchema(value);
  }
  
  return cleaned;
}
