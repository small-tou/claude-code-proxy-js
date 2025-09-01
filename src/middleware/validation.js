import { logger } from '../utils/logger.js';
import { mapModel } from '../services/modelMapper.js';

/**
 * Middleware to validate and process Anthropic API requests
 * @param {Object} schema - Zod schema to validate against
 * @returns {Function} - Express middleware function
 */
export function validateRequest(schema) {
  return (req, res, next) => {
    try {
      // Parse and validate the request body
      const result = schema.safeParse(req.body);
      
      if (!result.success) {
        logger.error('Request validation failed:', result.error.errors);
        return res.status(400).json({
          error: 'Invalid request format',
          details: result.error.errors
        });
      }
      
      // Store original model before mapping
      const originalModel = result.data.model;
      
      // Map the model
      result.data.model = mapModel(originalModel);
      result.data.original_model = originalModel;
      
      // Store validated data in request
      req.validatedData = result.data;
      
      next();
    } catch (error) {
      logger.error('Validation middleware error:', error);
      res.status(500).json({
        error: 'Internal server error during validation',
        message: error.message
      });
    }
  };
}

/**
 * Middleware to handle OpenAI model request format conversion
 */
export function handleOpenAIFormat(req, res, next) {
  try {
    const data = req.validatedData;
    
    // Special handling for OpenAI models
    if (data.model.startsWith('openai/') && data.messages) {
      logger.debug(`Processing OpenAI model request: ${data.model}`);
      
      // Convert complex content blocks to simple strings for OpenAI compatibility
      for (let i = 0; i < data.messages.length; i++) {
        const msg = data.messages[i];
        
        // Handle content field
        if (msg.content && Array.isArray(msg.content)) {
          // Check for tool_result only messages
          const isOnlyToolResult = msg.content.every(block => 
            typeof block === 'object' && block.type === 'tool_result'
          );
          
          if (isOnlyToolResult && msg.content.length > 0) {
            logger.warn('Found message with only tool_result content - converting to text');
            let allText = '';
            
            for (const block of msg.content) {
              allText += 'Tool Result:\n';
              const resultContent = block.content || [];
              
              if (Array.isArray(resultContent)) {
                for (const item of resultContent) {
                  if (item?.type === 'text') {
                    allText += item.text + '\n';
                  } else if (typeof item === 'object') {
                    try {
                      allText += JSON.stringify(item) + '\n';
                    } catch {
                      allText += String(item) + '\n';
                    }
                  }
                }
              } else if (typeof resultContent === 'string') {
                allText += resultContent + '\n';
              } else {
                try {
                  allText += JSON.stringify(resultContent) + '\n';
                } catch {
                  allText += String(resultContent) + '\n';
                }
              }
            }
            
            data.messages[i].content = allText.trim() || '...';
            continue;
          }
          
          // Convert complex content blocks to simple string
          let textContent = '';
          for (const block of msg.content) {
            if (typeof block === 'object') {
              if (block.type === 'text') {
                textContent += block.text + '\n';
              } else if (block.type === 'tool_result') {
                const toolId = block.tool_use_id || 'unknown';
                textContent += `[Tool Result ID: ${toolId}]\n`;
                
                const resultContent = block.content || [];
                if (Array.isArray(resultContent)) {
                  for (const item of resultContent) {
                    if (item?.type === 'text') {
                      textContent += item.text + '\n';
                    } else if (typeof item === 'object') {
                      try {
                        textContent += JSON.stringify(item) + '\n';
                      } catch {
                        textContent += String(item) + '\n';
                      }
                    }
                  }
                } else {
                  try {
                    textContent += JSON.stringify(resultContent) + '\n';
                  } catch {
                    textContent += String(resultContent) + '\n';
                  }
                }
              } else if (block.type === 'tool_use') {
                const toolName = block.name || 'unknown';
                const toolId = block.id || 'unknown';
                const toolInput = JSON.stringify(block.input || {});
                textContent += `[Tool: ${toolName} (ID: ${toolId})]\nInput: ${toolInput}\n\n`;
              } else if (block.type === 'image') {
                textContent += '[Image content - not displayed in text format]\n';
              }
            }
          }
          
          // Ensure content is never empty
          if (!textContent.trim()) {
            textContent = '...';
          }
          
          data.messages[i].content = textContent.trim();
        } else if (msg.content === null || msg.content === undefined) {
          data.messages[i].content = '...';
        }
      }
      
      // Final validation - ensure no content is still an array
      for (let i = 0; i < data.messages.length; i++) {
        const msg = data.messages[i];
        if (Array.isArray(msg.content)) {
          logger.warn(`CRITICAL: Message ${i} still has array content after processing`);
          try {
            data.messages[i].content = JSON.stringify(msg.content);
          } catch {
            data.messages[i].content = '...';
          }
        }
      }
    }
    
    next();
  } catch (error) {
    logger.error('OpenAI format handling error:', error);
    res.status(500).json({
      error: 'Error processing request for OpenAI format',
      message: error.message
    });
  }
}
