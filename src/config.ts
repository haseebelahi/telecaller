import dotenv from 'dotenv';

// Load environment variables
dotenv.config();

export interface Config {
  livekit: {
    url: string;
    apiKey: string;
    apiSecret: string;
  };
  sip: {
    address: string;
    username: string;
    password: string;
    phoneNumber: string;
  };
  app: {
    excelFilePath: string;
    callDelayMs: number;
    aiAgentIdentity: string;
  };
}

function getRequiredEnvVar(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(`Required environment variable ${name} is not set`);
  }
  return value;
}

export const config: Config = {
  livekit: {
    url: getRequiredEnvVar('LIVEKIT_URL'),
    apiKey: getRequiredEnvVar('LIVEKIT_API_KEY'),
    apiSecret: getRequiredEnvVar('LIVEKIT_API_SECRET'),
  },
  sip: {
    address: getRequiredEnvVar('SIP_ADDRESS'),
    username: getRequiredEnvVar('SIP_USERNAME'),
    password: getRequiredEnvVar('SIP_PASSWORD'),
    phoneNumber: getRequiredEnvVar('SIP_PHONE_NUMBER'),
  },
  app: {
    excelFilePath: process.env.EXCEL_FILE_PATH || './phone-numbers.xlsx',
    callDelayMs: parseInt(process.env.CALL_DELAY_MS || '5000'),
    aiAgentIdentity: process.env.AI_AGENT_IDENTITY || 'ai-agent',
  },
};