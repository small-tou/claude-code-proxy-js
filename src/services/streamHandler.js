import { v4 as uuidv4 } from 'uuid';
import { logger } from '../utils/logger.js';

/**
 * Handle streaming responses from LiteLLM and convert to Anthropic format
 * @param {AsyncIterable} responseStream - The streaming response from LiteLLM
 * @param {Object} originalRequest - The original Anthropic request
 * @param {Object} res - Express response object
 */
export async function handleStreaming(responseStream, originalRequest, res) {
  try {
    const messageId = `msg_${uuidv4().replace(/-/g, '').substring(0, 24)}`;
    
    // Send message_start event
    const messageData = {
      type: 'message_start',
      message: {
        id: messageId,
        type: 'message',
        role: 'assistant',
        model: originalRequest.model,
        content: [],
        stop_reason: null,
        stop_sequence: null,
        usage: {
          input_tokens: 0,
          cache_creation_input_tokens: 0,
          cache_read_input_tokens: 0,
          output_tokens: 0
        }
      }
    };
    res.write(`event: message_start\ndata: ${JSON.stringify(messageData)}\n\n`);
    
    // Content block index for the first text block
    res.write(`event: content_block_start\ndata: ${JSON.stringify({
      type: 'content_block_start',
      index: 0,
      content_block: { type: 'text', text: '' }
    })}\n\n`);
    
    // Send a ping to keep the connection alive
    res.write(`event: ping\ndata: ${JSON.stringify({ type: 'ping' })}\n\n`);
    
    let toolIndex = null;
    let currentToolCall = null;
    let toolContent = '';
    let accumulatedText = '';
    let textSent = false;
    let textBlockClosed = false;
    let inputTokens = 0;
    let outputTokens = 0;
    let hasSentStopReason = false;
    let lastToolIndex = 0;
    
    // Process each chunk from the stream (litellm returns an async iterable)
    try {
      for await (const chunk of responseStream) {
        processChunk(chunk);
      }
      
      // If we reach here without sending stop reason, finalize the stream
      if (!hasSentStopReason) {
        finalizeStream();
      }
    } catch (error) {
      logger.error('Stream processing error:', error);
      sendErrorResponse();
    }
    
    function processChunk(chunk) {
      try {
        // Check for usage data
        if (chunk.usage) {
          if (chunk.usage.prompt_tokens) {
            inputTokens = chunk.usage.prompt_tokens;
          }
          if (chunk.usage.completion_tokens) {
            outputTokens = chunk.usage.completion_tokens;
          }
        }
        
        // Handle choices
        if (chunk.choices && chunk.choices.length > 0) {
          const choice = chunk.choices[0];
          const delta = choice.delta || choice.message || {};
          const finishReason = choice.finish_reason;
          
          // Process text content
          if (delta.content && delta.content !== '') {
            accumulatedText += delta.content;
            
            if (toolIndex === null && !textBlockClosed) {
              textSent = true;
              res.write(`event: content_block_delta\ndata: ${JSON.stringify({
                type: 'content_block_delta',
                index: 0,
                delta: { type: 'text_delta', text: delta.content }
              })}\n\n`);
            }
          }
          
          // Process tool calls
          if (delta.tool_calls) {
            // First tool call - handle text properly
            if (toolIndex === null) {
              if (textSent && !textBlockClosed) {
                textBlockClosed = true;
                res.write(`event: content_block_stop\ndata: ${JSON.stringify({
                  type: 'content_block_stop',
                  index: 0
                })}\n\n`);
              } else if (accumulatedText && !textSent && !textBlockClosed) {
                textSent = true;
                res.write(`event: content_block_delta\ndata: ${JSON.stringify({
                  type: 'content_block_delta',
                  index: 0,
                  delta: { type: 'text_delta', text: accumulatedText }
                })}\n\n`);
                textBlockClosed = true;
                res.write(`event: content_block_stop\ndata: ${JSON.stringify({
                  type: 'content_block_stop',
                  index: 0
                })}\n\n`);
              } else if (!textBlockClosed) {
                textBlockClosed = true;
                res.write(`event: content_block_stop\ndata: ${JSON.stringify({
                  type: 'content_block_stop',
                  index: 0
                })}\n\n`);
              }
            }
            
            const toolCalls = Array.isArray(delta.tool_calls) ? delta.tool_calls : [delta.tool_calls];
            
            for (const toolCall of toolCalls) {
              const currentIndex = toolCall.index || 0;
              
              if (toolIndex === null || currentIndex !== toolIndex) {
                toolIndex = currentIndex;
                lastToolIndex += 1;
                const anthropicToolIndex = lastToolIndex;
                
                const func = toolCall.function || {};
                const name = func.name || '';
                const toolId = toolCall.id || `toolu_${uuidv4().replace(/-/g, '').substring(0, 24)}`;
                
                res.write(`event: content_block_start\ndata: ${JSON.stringify({
                  type: 'content_block_start',
                  index: anthropicToolIndex,
                  content_block: { type: 'tool_use', id: toolId, name, input: {} }
                })}\n\n`);
                
                currentToolCall = toolCall;
                toolContent = '';
              }
              
              const args = toolCall.function?.arguments;
              if (args) {
                let argsJson = args;
                try {
                  if (typeof args === 'object') {
                    argsJson = JSON.stringify(args);
                  } else {
                    JSON.parse(args); // Validate JSON
                  }
                } catch {
                  // If not valid JSON, treat as string fragment
                }
                
                toolContent += typeof argsJson === 'string' ? argsJson : '';
                
                res.write(`event: content_block_delta\ndata: ${JSON.stringify({
                  type: 'content_block_delta',
                  index: lastToolIndex,
                  delta: { type: 'input_json_delta', partial_json: argsJson }
                })}\n\n`);
              }
            }
          }
          
          // Process finish_reason
          if (finishReason && !hasSentStopReason) {
            hasSentStopReason = true;
            finalizeStream(finishReason);
          }
        }
      } catch (error) {
        logger.error('Error processing chunk:', error);
      }
    }
    
    function finalizeStream(finishReason = 'stop') {
      // Close any open tool call blocks
      if (toolIndex !== null) {
        for (let i = 1; i <= lastToolIndex; i++) {
          res.write(`event: content_block_stop\ndata: ${JSON.stringify({
            type: 'content_block_stop',
            index: i
          })}\n\n`);
        }
      }
      
      // Close text block if not closed
      if (!textBlockClosed) {
        if (accumulatedText && !textSent) {
          res.write(`event: content_block_delta\ndata: ${JSON.stringify({
            type: 'content_block_delta',
            index: 0,
            delta: { type: 'text_delta', text: accumulatedText }
          })}\n\n`);
        }
        res.write(`event: content_block_stop\ndata: ${JSON.stringify({
          type: 'content_block_stop',
          index: 0
        })}\n\n`);
      }
      
      // Map finish reason to stop reason
      let stopReason = 'end_turn';
      if (finishReason === 'length') {
        stopReason = 'max_tokens';
      } else if (finishReason === 'tool_calls') {
        stopReason = 'tool_use';
      }
      
      // Send message_delta with stop reason and usage
      const usage = { output_tokens: outputTokens };
      res.write(`event: message_delta\ndata: ${JSON.stringify({
        type: 'message_delta',
        delta: { stop_reason: stopReason, stop_sequence: null },
        usage
      })}\n\n`);
      
      // Send message_stop event
      res.write(`event: message_stop\ndata: ${JSON.stringify({ type: 'message_stop' })}\n\n`);
      
      // Send final [DONE] marker
      res.write('data: [DONE]\n\n');
    }
    
    function sendErrorResponse() {
      res.write(`event: message_delta\ndata: ${JSON.stringify({
        type: 'message_delta',
        delta: { stop_reason: 'error', stop_sequence: null },
        usage: { output_tokens: 0 }
      })}\n\n`);
      
      res.write(`event: message_stop\ndata: ${JSON.stringify({ type: 'message_stop' })}\n\n`);
      res.write('data: [DONE]\n\n');
    }
    
  } catch (error) {
    logger.error('Error in streaming handler:', error);
    
    // Send error response
    res.write(`event: message_delta\ndata: ${JSON.stringify({
      type: 'message_delta',
      delta: { stop_reason: 'error', stop_sequence: null },
      usage: { output_tokens: 0 }
    })}\n\n`);
    
    res.write(`event: message_stop\ndata: ${JSON.stringify({ type: 'message_stop' })}\n\n`);
    res.write('data: [DONE]\n\n');
  }
}
