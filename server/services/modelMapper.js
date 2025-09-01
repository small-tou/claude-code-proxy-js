import { logger } from '../utils/logger.js';
import { PREFERRED_PROVIDER, BIG_MODEL, SMALL_MODEL, OPENAI_MODELS, GEMINI_MODELS } from '../config/index.js';

/**
 * Maps and validates model names according to the configuration
 * @param {string} originalModel - The original model name from the request
 * @returns {string} - The mapped model name with appropriate prefix
 */
export function mapModel(originalModel) {
  let newModel = originalModel;
  const cleanModel = removeProviderPrefix(originalModel);

  logger.debug(`📋 MODEL VALIDATION: Original='${originalModel}', Preferred='${PREFERRED_PROVIDER}', BIG='${BIG_MODEL}', SMALL='${SMALL_MODEL}'`);

  let mapped = false;

  // Mapping logic based on preferred provider
  if (PREFERRED_PROVIDER === 'anthropic') {
    // Don't remap to big/small models, just add the prefix
    newModel = `anthropic/${cleanModel}`;
    mapped = true;
  }
  // Map Haiku to SMALL_MODEL based on provider preference
  else if (cleanModel.toLowerCase().includes('haiku')) {
    if (PREFERRED_PROVIDER === 'google' && GEMINI_MODELS.includes(SMALL_MODEL)) {
      newModel = `gemini/${SMALL_MODEL}`;
      mapped = true;
    } else {
      newModel = `openai/${SMALL_MODEL}`;
      mapped = true;
    }
  }
  // Map Sonnet to BIG_MODEL based on provider preference
  else if (cleanModel.toLowerCase().includes('sonnet')) {
    if (PREFERRED_PROVIDER === 'google' && GEMINI_MODELS.includes(BIG_MODEL)) {
      newModel = `gemini/${BIG_MODEL}`;
      mapped = true;
    } else {
      newModel = `openai/${BIG_MODEL}`;
      mapped = true;
    }
  }
  // Add prefixes to non-mapped models if they match known lists
  else if (!mapped) {
    if (GEMINI_MODELS.includes(cleanModel) && !originalModel.startsWith('gemini/')) {
      newModel = `gemini/${cleanModel}`;
      mapped = true;
    } else if (OPENAI_MODELS.includes(cleanModel) && !originalModel.startsWith('openai/')) {
      newModel = `openai/${cleanModel}`;
      mapped = true;
    }
  }

  if (mapped) {
    logger.debug(`📌 MODEL MAPPING: '${originalModel}' ➡️ '${newModel}'`);
  } else {
    // If no mapping occurred and no prefix exists, log warning
    if (!hasProviderPrefix(originalModel)) {
      logger.warn(`⚠️ No prefix or mapping rule for model: '${originalModel}'. Using as is.`);
    }
    newModel = originalModel; // Ensure we return the original if no rule applied
  }

  return newModel;
}

/**
 * Removes provider prefixes from model names
 * @param {string} model - The model name
 * @returns {string} - The model name without provider prefix
 */
function removeProviderPrefix(model) {
  if (model.startsWith('anthropic/')) {
    return model.substring(10);
  } else if (model.startsWith('openai/')) {
    return model.substring(7);
  } else if (model.startsWith('gemini/')) {
    return model.substring(7);
  }
  return model;
}

/**
 * Checks if model name has a provider prefix
 * @param {string} model - The model name
 * @returns {boolean} - True if model has a provider prefix
 */
function hasProviderPrefix(model) {
  return model.startsWith('openai/') || model.startsWith('gemini/') || model.startsWith('anthropic/');
}

/**
 * Gets the display name for a model (without provider prefix)
 * @param {string} model - The model name
 * @returns {string} - The display name
 */
export function getModelDisplayName(model) {
  if (model.includes('/')) {
    return model.split('/').pop();
  }
  return model;
}
