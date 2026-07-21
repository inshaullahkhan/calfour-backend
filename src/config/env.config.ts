const DEV_JWT_SECRET = 'calfour-dev-secret';

export function isProduction(): boolean {
  return process.env.NODE_ENV === 'production';
}

export function getCorsOrigins(): string[] | true {
  const raw = process.env.CORS_ORIGINS?.trim();
  if (!raw) {
    return isProduction()
      ? ['https://calfour.com', 'https://www.calfour.com']
      : true;
  }

  if (raw === '*') {
    return true;
  }

  return raw
    .split(',')
    .map((origin) => origin.trim())
    .filter(Boolean);
}

export function getPublicApiUrl(): string | undefined {
  const url = process.env.PUBLIC_API_URL?.trim();
  if (!url) {
    return undefined;
  }
  return url.replace(/\/+$/, '');
}

export function shouldSynchronizeDatabase(): boolean {
  const explicit = process.env.DB_SYNC?.trim().toLowerCase();
  if (explicit === 'true') return true;
  if (explicit === 'false') return false;
  return !isProduction();
}

export function validateProductionEnv(): void {
  if (!isProduction()) {
    return;
  }

  const missing: string[] = [];
  const required = ['DB_HOST', 'DB_USER', 'DB_PASSWORD', 'DB_NAME', 'JWT_SECRET'];

  for (const key of required) {
    if (!process.env[key]?.trim()) {
      missing.push(key);
    }
  }

  if (missing.length > 0) {
    throw new Error(`Missing required production env vars: ${missing.join(', ')}`);
  }

  const jwtSecret = process.env.JWT_SECRET?.trim();
  if (!jwtSecret || jwtSecret === DEV_JWT_SECRET) {
    throw new Error('JWT_SECRET must be set to a strong unique value in production');
  }

  const adminPassword = process.env.ADMIN_PASSWORD?.trim();
  if (adminPassword === 'admin123') {
    console.warn(
      '[calfour-api] WARNING: ADMIN_PASSWORD is still the default. Change it before going live.',
    );
  }
}
