import { completion } from '@yucekj/litellm';
import { logger } from '../utils/logger.js';
import { ANTHROPIC_API_KEY, OPENAI_API_KEY, GEMINI_API_KEY, OPENAI_BASE_URL } from '../config/index.js';

/**
 * LiteLLM client wrapper for unified API access
 */
export class LiteLLMClient {
  constructor() {
    // Set environment variables for litellm
    this.setupEnvironment();
  }

  /**
   * Setup environment variables for litellm
   */
  setupEnvironment() {
    if (OPENAI_API_KEY) {
      process.env.OPENAI_API_KEY = OPENAI_API_KEY;
    }
    if (ANTHROPIC_API_KEY) {
      process.env.ANTHROPIC_API_KEY = ANTHROPIC_API_KEY;
    }
    if (GEMINI_API_KEY) {
      process.env.GEMINI_API_KEY = GEMINI_API_KEY;
    }
    if (OPENAI_BASE_URL) {
      process.env.OPENAI_BASE_URL = OPENAI_BASE_URL;
    }
  }

  /**
   * Set request-specific environment variables without overriding defaults
   * @param {Object} request - The request parameters
   */
  setRequestEnvironment(request) {
    const { api_key, api_base } = request;
    
    // Only set API key if provided and not already set
    if (api_key) {
      if (request.model.startsWith('openai/') && !process.env.OPENAI_API_KEY) {
        process.env.OPENAI_API_KEY = api_key;
      } else if (request.model.startsWith('anthropic/') && !process.env.ANTHROPIC_API_KEY) {
        process.env.ANTHROPIC_API_KEY = api_key;
      } else if (request.model.startsWith('gemini/') && !process.env.GEMINI_API_KEY) {
        process.env.GEMINI_API_KEY = api_key;
      }
    }
    
    // Only set base URL if provided and not already set
    if (api_base && request.model.startsWith('openai/') && !process.env.OPENAI_BASE_URL) {
      process.env.OPENAI_BASE_URL = api_base;
    }
  }

  /**
   * Make a completion request using litellm
   * @param {Object} request - The request parameters
   * @returns {Promise<Object>} - The response from the API
   */
  async completion(request) {
    try {
      const { api_key, api_base, ...requestBody } = request;
      
      // Set request-specific environment variables
      this.setRequestEnvironment(request);
      
      // Remove provider prefix from model name for LiteLLM
      if (requestBody.model.includes('/')) {
        requestBody.model = requestBody.model.split('/')[1];
        logger.debug(`Removed provider prefix, using model: ${requestBody.model}`);
      }
      
      logger.debug(`Making completion request with model: ${requestBody.model}`);
      logger.debug(`Request parameters:`, {
        model: requestBody.model,
        messages: requestBody.messages?.length ? `${requestBody.messages.length} messages` : 'no messages',
        max_tokens: requestBody.max_tokens,
        stream: requestBody.stream,
        temperature: requestBody.temperature
      });
      
      // Use litellm completion
      const response = await completion(requestBody);
      
      logger.debug(`✅ Completion successful for model: ${requestBody.model}`);
      return response;
      
    } catch (error) {
      logger.error('LiteLLM completion error:', {
        message: error.message,
        model: request.model,
        stack: error.stack
      });
      throw this.handleError(error);
    }
  }

  /**
   * Make a streaming completion request using litellm
   * @param {Object} request - The request parameters
   * @returns {Promise<AsyncIterable>} - The streaming response
   */
  async streamCompletion(request) {
    try {
      const { api_key, api_base, ...requestBody } = request;
      
      // Ensure streaming is enabled
      requestBody.stream = true;
      
      // Set request-specific environment variables
      this.setRequestEnvironment(request);
      
      // Remove provider prefix from model name for LiteLLM
      if (requestBody.model.includes('/')) {
        requestBody.model = requestBody.model.split('/')[1];
        logger.debug(`Removed provider prefix, using model: ${requestBody.model}`);
      }
      
      logger.debug(`Making streaming completion request with model: ${requestBody.model}`);
      
      // Use litellm streaming completion
      const stream = await completion(requestBody);
      
      logger.debug(`✅ Streaming started for model: ${requestBody.model}`);
      return stream;
      
    } catch (error) {
      logger.error('LiteLLM streaming completion error:', {
        message: error.message,
        model: request.model,
        stack: error.stack
      });
      throw this.handleError(error);
    }
  }

  /**
   * Count tokens for a request (simplified implementation)
   * @param {Object} request - The request to count tokens for
   * @returns {Promise<number>} - The token count
   */
  async countTokens(request) {
    // Simple token estimation - litellm doesn't have a direct token counting method
    const { messages } = request;
    let tokenCount = 0;
    
    for (const message of messages) {
      if (typeof message.content === 'string') {
        // Rough estimation: ~4 characters per token
        tokenCount += Math.ceil(message.content.length / 4);
      } else if (Array.isArray(message.content)) {
        for (const block of message.content) {
          if (block.type === 'text') {
            tokenCount += Math.ceil(block.text.length / 4);
          }
        }
      }
    }
    
    logger.debug(`Token count estimation: ${tokenCount} tokens`);
    return tokenCount;
  }

  /**
   * Handle API errors
   * @param {Error} error - The error object
   * @returns {Error} - Formatted error
   */
  handleError(error) {
    logger.error('LiteLLM Error details:', {
      message: error.message,
      name: error.name,
      stack: error.stack
    });

    // Check if it's a specific API error
    if (error.message) {
      if (error.message.includes('401') || error.message.includes('Unauthorized')) {
        const authError = new Error('Authentication failed - please check your API key');
        authError.status_code = 401;
        return authError;
      } else if (error.message.includes('403') || error.message.includes('Forbidden')) {
        const forbiddenError = new Error('Access forbidden - API key may not have required permissions');
        forbiddenError.status_code = 403;
        return forbiddenError;
      } else if (error.message.includes('404') || error.message.includes('Not Found')) {
        const notFoundError = new Error('API endpoint not found - please check the model name and provider configuration');
        notFoundError.status_code = 404;
        return notFoundError;
      } else if (error.message.includes('429') || error.message.includes('Rate limit')) {
        const rateLimitError = new Error('Rate limit exceeded - please try again later');
        rateLimitError.status_code = 429;
        return rateLimitError;
      }
    }

    // Default error handling
    const apiError = new Error(error.message || 'LiteLLM API request failed');
    apiError.status_code = 500;
    return apiError;
  }
}

export const litellmClient = new LiteLLMClient();