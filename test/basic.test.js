import { strict as assert } from 'assert';
import { test } from 'node:test';
import { mapModel, getModelDisplayName } from '../src/services/modelMapper.js';

test('Model mapping tests', async (t) => {
  await t.test('should map haiku to small model', () => {
    const result = mapModel('claude-3-haiku-20240307');
    assert(result.includes('gpt-4.1-mini'), `Expected gpt-4.1-mini in result, got: ${result}`);
  });

  await t.test('should map sonnet to big model', () => {
    const result = mapModel('claude-3-sonnet-20240229');
    assert(result.includes('gpt-4.1'), `Expected gpt-4.1 in result, got: ${result}`);
  });

  await t.test('should add openai prefix to openai models', () => {
    const result = mapModel('gpt-4o');
    assert.equal(result, 'openai/gpt-4o');
  });

  await t.test('should get display name correctly', () => {
    assert.equal(getModelDisplayName('openai/gpt-4o'), 'gpt-4o');
    assert.equal(getModelDisplayName('claude-3-haiku'), 'claude-3-haiku');
  });
});

test('Configuration validation', async (t) => {
  await t.test('should have required environment variables', async () => {
    // This test would check if at least one API key is configured
    // For now, just check that config module loads without errors
    const config = await import('../src/config/index.js');
    assert(config.PREFERRED_PROVIDER, 'PREFERRED_PROVIDER should be defined');
  });
});
