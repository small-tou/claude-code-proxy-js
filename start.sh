#!/bin/bash

# Claude Code Proxy - Node.js Version Startup Script

echo "🚀 Starting Claude Code Proxy (Node.js)..."

# Check if .env file exists
if [ ! -f .env ]; then
    echo "⚠️  No .env file found. Creating from template..."
    if [ -f env.example ]; then
        cp env.example .env
        echo "✅ Created .env from env.example"
        echo "📝 Please edit .env file and add your API keys before running again."
        exit 1
    else
        echo "❌ No env.example file found. Please create a .env file manually."
        exit 1
    fi
fi

# Check if node_modules exists
if [ ! -d node_modules ]; then
    echo "📦 Installing dependencies..."
    npm install
    if [ $? -ne 0 ]; then
        echo "❌ Failed to install dependencies"
        exit 1
    fi
fi

# Start the server
echo "🌟 Starting server..."
npm start
