import dotenv from 'dotenv';
import path from 'node:path';

// Determine which environment file to load
const appEnv = process.env.APP_ENV;
// CONFIGURATION is set by Xcode (e.g., 'Debug', 'Release', 'Uat', 'Staging')
// EAS_BUILD_PROFILE is set by EAS Build
const rawConfig = process.env.CONFIGURATION || process.env.EAS_BUILD_PROFILE || '';
const configName = rawConfig.toLowerCase();

let envFile = '';
const envMapping = {
  development: '.env.dev',
  dev: '.env.dev',
  utv: '.env.dev',
  staging: '.env',
  uat: '.env.uat',
  production: '.env.production'
};

// 1. Highest Priority: explicitly passed APP_ENV (e.g., APP_ENV=staging npx expo run:ios)
if (appEnv && envMapping[appEnv]) {
  envFile = envMapping[appEnv];
} 
// 2. Fallback to Xcode/EAS Configuration
else if (configName.includes('production') || configName.includes('release')) {
  envFile = '.env.production';
} else if (configName.includes('uat')) {
  envFile = '.env.uat';
} else if (configName.includes('staging')) {
  envFile = '.env';
} else if (configName.includes('debug') || configName.includes('development')) {
  envFile = '.env.dev';
} 
// 3. Absolute default
else {
  envFile = '.env'; // User explicitly requested fallback to .env
}

dotenv.config({ 
  path: path.resolve(__dirname, envFile),
  override: true 
});

console.log('--- ENV CONFIGURATION ---');
console.log(`Source APP_ENV: ${appEnv || 'None'}`);
console.log(`Source Xcode/EAS Config: ${rawConfig || 'None'}`);
console.log(`Loading File: ${envFile}`);
console.log(`API URL: ${process.env.API_URL}`);
console.log('-------------------------');

export default function appConfig({ config }) {
  return {
    ...config,
    extra: {
      ...config.extra,
      // Environment variables from .env file
      API_URL: process.env.API_URL || 'https://dev-golfapi.mroads.com',
      CONFIG_MODE: process.env.CONFIG_MODE || 'local',
    },
  };
}
