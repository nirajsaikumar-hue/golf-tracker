import Constants from 'expo-constants';

const extra = Constants.expoConfig?.extra || {};

export const API_URL = extra.API_URL || 'https://dev-golfapi.mroads.com';
export const CONFIG_MODE = extra.CONFIG_MODE || 'local';

console.log('--- APP RUNTIME CONFIG ---');
console.log(`API_URL: ${API_URL}`);
console.log(`CONFIG_MODE: ${CONFIG_MODE}`);
console.log('--------------------------');
