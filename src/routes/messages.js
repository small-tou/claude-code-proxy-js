import express from 'express';
import { MessagesRequest, TokenCountRequest } from '../models/anthropic.js';
import { validateRequest, handleOpenAIFormat } from '../middleware/validation.js';
import { convertAnthropicToLiteLLM, convertLiteLLMToAnthropic } from '../services/converter.js';
import { handleStreaming } from '../services/streamHandler.js';
import { litellmClient } from '../services/litellmClient.js';
import { logger } from '../utils/logger.js';
import { ANTHROPIC_API_KEY, OPENAI_API_KEY, GEMINI_API_KEY, OPENAI_BASE_URL } from '../config/index.js';

const router = express.Router();

/**
 * POST /v1/messages
 * Create a message (completion)
 */
router.post('/messages', 
  validateRequest(MessagesRequest),
  handleOpenAIFormat,
  async (req, res, next) => {
    try {
      const anthropicRequest = req.validatedData;
      
      logger.debug(`📊 PROCESSING REQUEST: Model=${anthropicRequest.model}, Stream=${anthropicRequest.stream}`);
      
      // Convert to LiteLLM format
      const litellmRequest = convertAnthropicToLiteLLM(anthropicRequest);
      
      // Set API key based on model type
      if (anthropicRequest.model.startsWith('openai/')) {
        litellmRequest.api_key = OPENAI_API_KEY;
        if (OPENAI_BASE_URL) {
          litellmRequest.api_base = OPENAI_BASE_URL;
          logger.debug(`Using OpenAI API key and custom base URL ${OPENAI_BASE_URL} for model: ${anthropicRequest.model}`);
        } else {
          logger.debug(`Using OpenAI API key for model: ${anthropicRequest.model}`);
        }
        logger.debug(`OpenAI API Key present: ${!!OPENAI_API_KEY}, length: ${OPENAI_API_KEY?.length || 0}`);
      } else if (anthropicRequest.model.startsWith('gemini/')) {
        litellmRequest.api_key = GEMINI_API_KEY;
        logger.debug(`Using Gemini API key for model: ${anthropicRequest.model}`);
        logger.debug(`Gemini API Key present: ${!!GEMINI_API_KEY}, length: ${GEMINI_API_KEY?.length || 0}`);
      } else {
        litellmRequest.api_key = ANTHROPIC_API_KEY;
        logger.debug(`Using Anthropic API key for model: ${anthropicRequest.model}`);
        logger.debug(`Anthropic API Key present: ${!!ANTHROPIC_API_KEY}, length: ${ANTHROPIC_API_KEY?.length || 0}`);
      }
      
      logger.debug(`Request for model: ${litellmRequest.model}, stream: ${litellmRequest.stream}`);
      
      if (anthropicRequest.stream) {
        // Handle streaming response
        const responseStream = await litellmClient.streamCompletion(litellmRequest);
        
        res.writeHead(200, {
          'Content-Type': 'text/event-stream',
          'Cache-Control': 'no-cache',
          'Connection': 'keep-alive'
        });
        
        try {
          await handleStreaming(responseStream, anthropicRequest, res);
        } catch (streamError) {
          logger.error('Streaming error:', streamError);
          res.write(`event: error\ndata: ${JSON.stringify({ error: streamError.message })}\n\n`);
        } finally {
          res.end();
        }
      } else {
        // Handle regular completion
        const startTime = Date.now();
        const litellmResponse = await litellmClient.completion(litellmRequest);
        logger.debug(`✅ RESPONSE RECEIVED: Model=${litellmRequest.model}, Time=${Date.now() - startTime}ms`);
        
        // Convert response back to Anthropic format
        const anthropicResponse = convertLiteLLMToAnthropic(litellmResponse, anthropicRequest);
        
        res.json(anthropicResponse);
      }
    } catch (error) {
      next(error);
    }
  }
);

/**
 * POST /v1/messages/count_tokens
 * Count tokens in a request
 */
router.post('/messages/count_tokens',
  validateRequest(TokenCountRequest),
  async (req, res, next) => {
    try {
      const tokenRequest = req.validatedData;
      
      logger.debug(`📊 TOKEN COUNT REQUEST: Model=${tokenRequest.model}`);
      
      // Create a minimal request for token counting
      const mockRequest = {
        model: tokenRequest.model,
        max_tokens: 100, // Arbitrary value not used for counting
        messages: tokenRequest.messages,
        system: tokenRequest.system,
        tools: tokenRequest.tools,
        tool_choice: tokenRequest.tool_choice,
        thinking: tokenRequest.thinking
      };
      
      // Convert to LiteLLM format for token counting
      const litellmRequest = convertAnthropicToLiteLLM(mockRequest);
      
      // Count tokens using our client
      const tokenCount = await litellmClient.countTokens(litellmRequest);
      
      res.json({
        input_tokens: tokenCount
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
