import path from 'path';
import dotenv from 'dotenv';

export function initializeEnv() {
  const envPath =
    process.env.NODE_ENV === 'production'
      ? path.join(process.resourcesPath, '.env')
      : '.env';

  dotenv.config({
    path: envPath,
  });
}
