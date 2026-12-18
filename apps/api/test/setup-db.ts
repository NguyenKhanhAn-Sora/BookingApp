if (!process.env.TEST_DATABASE_URL) {
  throw new Error('TEST_DATABASE_URL must point to a dedicated test database.');
}

process.env.DATABASE_URL = process.env.TEST_DATABASE_URL;
process.env.PORT = '3002';
