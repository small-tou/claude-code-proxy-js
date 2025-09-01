# Quick Start Guide

## 🚀 Get Started in 3 Steps

### 1. Setup Environment

```bash
# Copy the example environment file
cp env.example .env

# Edit .env and add your API key
# For OpenAI (default):
OPENAI_API_KEY=sk-your-openai-key-here

# For Anthropic (if you want direct Anthropic access):
# ANTHROPIC_API_KEY=sk-ant-your-anthropic-key-here

# For Gemini (if you want Google provider):
# GEMINI_API_KEY=your-gemini-key-here
```

### 2. Install and Start

```bash
# Install dependencies
npm install

# Start the server
npm start
```

### 3. Test the Setup

```bash
# Check configuration
npm run check:config

# Test LiteLLM integration
npm run test:litellm

# Test the proxy API
npm run test:api
```

## 🎯 Use with Claude Code

```bash
ANTHROPIC_BASE_URL=http://localhost:8082 claude
```

## 🧪 Available Test Commands

- `npm run check:config` - Verify API keys and configuration
- `npm run test:litellm` - Test direct LiteLLM integration
- `npm run test:api` - Test the proxy API endpoints
- `npm run dev` - Start in development mode with auto-reload

## 🔧 Configuration Options

### Provider Selection
- `PREFERRED_PROVIDER=openai` (default) - Use OpenAI models
- `PREFERRED_PROVIDER=google` - Use Gemini models  
- `PREFERRED_PROVIDER=anthropic` - Use Anthropic models directly

### Model Mapping
- `BIG_MODEL=gpt-4o` - Model for Claude Sonnet requests
- `SMALL_MODEL=gpt-4o-mini` - Model for Claude Haiku requests

### Debug Mode
```bash
# Set in .env for detailed logging
LOG_LEVEL=debug
NODE_ENV=development
```

## 🆘 Troubleshooting

### Common Issues

1. **401 Unauthorized**
   - Check your API key is correct
   - Verify the key has proper permissions
   - Run `npm run check:config` to validate

2. **404 Not Found**
   - Verify model names are correct
   - Check provider configuration
   - Ensure API endpoints are accessible

3. **Rate Limits**
   - Wait and retry
   - Consider upgrading your API plan
   - Use different models with higher limits

### Getting Help

1. Check the logs with `LOG_LEVEL=debug`
2. Run configuration check: `npm run check:config`
3. Test individual components: `npm run test:litellm`
4. Review the FIXES.md for known issues and solutions

## 🎉 Success!

If all tests pass, your Claude Code Proxy is ready to use! The proxy will:

- ✅ Accept Claude API requests on `http://localhost:8082`
- ✅ Automatically map models based on your configuration
- ✅ Forward requests to the appropriate provider (OpenAI/Gemini/Anthropic)
- ✅ Convert responses back to Claude format
- ✅ Support both streaming and non-streaming requests
