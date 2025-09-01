import { logger, logRequestBeautifully } from '../utils/logger.js';
import { getModelDisplayName } from '../services/modelMapper.js';

/**
 * Middleware to log requests
 */
export function requestLogger(req, res, next) {
  const start = Date.now();
  const method = req.method;
  const path = req.path;
  
  logger.debug(`Request: ${method} ${path}`);
  
  // Capture response details
  const originalSend = res.send;
  res.send = function(data) {
    const duration = Date.now() - start;
    const statusCode = res.statusCode;
    
    // Log request details if we have validated data
    if (req.validatedData) {
      const originalModel = req.validatedData.original_model || req.validatedData.model;
      const mappedModel = req.validatedData.model;
      const claudeDisplay = getModelDisplayName(originalModel);
      const numMessages = req.validatedData.messages?.length || 0;
      const numTools = req.validatedData.tools?.length || 0;
      
      logRequestBeautifully(method, path, claudeDisplay, mappedModel, numMessages, numTools, statusCode);
    }
    
    logger.debug(`Response: ${method} ${path} - ${statusCode} (${duration}ms)`);
    
    return originalSend.call(this, data);
  };
  
  next();
}

/**
 * Safely serialize error objects, avoiding circular references
 */
function serializeError(err) {
  const serialized = {
    message: err.message,
    name: err.name,
    stack: err.stack
  };
  
  // Add specific properties if they exist and are serializable
  if (err.status_code) serialized.status_code = err.status_code;
  if (err.code) serialized.code = err.code;
  
  // Try to add response data if it exists and is serializable
  if (err.response) {
    try {
      JSON.stringify(err.response);
      serialized.response = err.response;
    } catch {
      // If response can't be serialized, just include basic info
      serialized.response = typeof err.response === 'object' ? '[Complex Object]' : err.response;
    }
  }
  
  return serialized;
}

/**
 * Middleware to handle errors
 */
export function errorHandler(err, req, res, next) {
  const serializedError = serializeError(err);
  
  logger.error('Request error:', {
    ...serializedError,
    method: req.method,
    path: req.path,
    // Only include body for non-GET requests and limit size
    body: req.method !== 'GET' && req.body ? 
      JSON.stringify(req.body).substring(0, 1000) + '...' : undefined
  });
  
  // Handle specific error types
  if (err.status_code) {
    return res.status(err.status_code).json({
      error: err.message,
      details: serializedError.response || null
    });
  }
  
  // Handle validation errors
  if (err.name === 'ValidationError') {
    return res.status(400).json({
      error: 'Validation failed',
      details: err.message
    });
  }
  
  // Handle network errors
  if (err.code === 'ECONNREFUSED' || err.code === 'ETIMEDOUT') {
    return res.status(502).json({
      error: 'Service unavailable',
      message: 'Unable to connect to upstream service'
    });
  }
  
  // Handle axios errors
  if (err.response && err.response.status) {
    let errorMessage = err.message || 'API request failed';
    
    // Provide more specific error messages for common issues
    if (err.response.status === 401) {
      errorMessage = 'Authentication failed - please check your API key';
    } else if (err.response.status === 403) {
      errorMessage = 'Access forbidden - API key may not have required permissions';
    } else if (err.response.status === 404) {
      errorMessage = 'API endpoint not found - please check the model name and provider configuration';
    } else if (err.response.status === 429) {
      errorMessage = 'Rate limit exceeded - please try again later';
    }
    
    return res.status(err.response.status).json({
      error: errorMessage,
      details: err.response.data || null
    });
  }
  
  // Default error response
  res.status(500).json({
    error: 'Internal server error',
    message: process.env.NODE_ENV === 'development' ? err.message : 'Something went wrong'
  });
}
