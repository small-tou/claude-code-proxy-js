import winston from 'winston';

// Define color codes
const colors = {
  CYAN: '\x1b[96m',
  BLUE: '\x1b[94m',
  GREEN: '\x1b[92m',
  YELLOW: '\x1b[93m',
  RED: '\x1b[91m',
  MAGENTA: '\x1b[95m',
  RESET: '\x1b[0m',
  BOLD: '\x1b[1m',
  UNDERLINE: '\x1b[4m',
  DIM: '\x1b[2m'
};

// Custom format for console output
const consoleFormat = winston.format.combine(
  winston.format.timestamp(),
  winston.format.errors({ stack: true }),
  winston.format.printf(({ timestamp, level, message, stack }) => {
    let output = `${timestamp} - ${level.toUpperCase()}: ${message}`;
    if (stack) {
      output += `\n${stack}`;
    }
    return output;
  })
);

// Create logger
export const logger = winston.createLogger({
  level: process.env.LOG_LEVEL || 'warn',
  format: winston.format.combine(
    winston.format.timestamp(),
    winston.format.errors({ stack: true }),
    winston.format.json()
  ),
  transports: [
    new winston.transports.Console({
      format: consoleFormat
    })
  ]
});

// Beautiful request logging function
export function logRequestBeautifully(method, path, claudeModel, mappedModel, numMessages, numTools, statusCode) {
  const claudeDisplay = `${colors.CYAN}${claudeModel}${colors.RESET}`;
  
  let endpoint = path;
  if (endpoint.includes('?')) {
    endpoint = endpoint.split('?')[0];
  }
  
  let mappedDisplay = mappedModel;
  if (mappedDisplay.includes('/')) {
    mappedDisplay = mappedDisplay.split('/').pop();
  }
  mappedDisplay = `${colors.GREEN}${mappedDisplay}${colors.RESET}`;
  
  const toolsStr = `${colors.MAGENTA}${numTools} tools${colors.RESET}`;
  const messagesStr = `${colors.BLUE}${numMessages} messages${colors.RESET}`;
  
  const statusStr = statusCode === 200 
    ? `${colors.GREEN}✓ ${statusCode} OK${colors.RESET}` 
    : `${colors.RED}✗ ${statusCode}${colors.RESET}`;
  
  const logLine = `${colors.BOLD}${method} ${endpoint}${colors.RESET} ${statusStr}`;
  const modelLine = `${claudeDisplay} → ${mappedDisplay} ${toolsStr} ${messagesStr}`;
  
  console.log(logLine);
  console.log(modelLine);
}

export default logger;
