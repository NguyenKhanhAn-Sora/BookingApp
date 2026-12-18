export function validateEnvironment(env: Record<string, unknown>) {
  const port = env.PORT ?? '3002';
  if (
    typeof port !== 'string' ||
    !/^\d+$/.test(port) ||
    Number(port) < 1 ||
    Number(port) > 65535
  ) {
    throw new Error('PORT must be an integer between 1 and 65535.');
  }

  if (typeof env.DATABASE_URL !== 'string' || !env.DATABASE_URL.trim()) {
    throw new Error('DATABASE_URL is required.');
  }

  let url: URL;
  try {
    url = new URL(env.DATABASE_URL);
  } catch {
    throw new Error('DATABASE_URL must be a valid PostgreSQL connection URL.');
  }

  if (
    !['postgres:', 'postgresql:'].includes(url.protocol) ||
    !url.hostname ||
    !url.pathname ||
    url.pathname === '/'
  ) {
    throw new Error(
      'DATABASE_URL must specify a PostgreSQL host and database.',
    );
  }

  return { ...env, PORT: Number(port) };
}
