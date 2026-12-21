import { existsSync } from 'node:fs';

// Keys come from the server's environment or its `.env` file (a variable already set wins), never
// from the browser.

if (existsSync('.env')) process.loadEnvFile('.env');
export const env = process.env;
