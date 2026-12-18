import { execFileSync } from 'node:child_process';

export function seedTestDatabase() {
  const databaseUrl = process.env.TEST_DATABASE_URL;
  if (!databaseUrl) {
    throw new Error(
      'TEST_DATABASE_URL must point to a dedicated test database.',
    );
  }
  execFileSync(process.execPath, ['-r', 'ts-node/register', 'prisma/seed.ts'], {
    cwd: process.cwd(),
    env: {
      ...process.env,
      DATABASE_URL: databaseUrl,
      TS_NODE_PROJECT: 'tsconfig.seed.json',
    },
    stdio: 'pipe',
  });
}
