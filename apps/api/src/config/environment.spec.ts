import { validateEnvironment } from './environment';

describe('validateEnvironment', () => {
  const databaseUrl = 'postgresql://user:password@localhost:5432/bookly';

  it('requires a valid PostgreSQL database URL', () => {
    for (const value of [
      undefined,
      '',
      'not-a-url',
      'https://localhost/bookly',
      'postgresql://localhost/',
    ]) {
      expect(() => validateEnvironment({ DATABASE_URL: value })).toThrow(
        'DATABASE_URL',
      );
    }
  });

  it('defaults the port and converts a valid custom port', () => {
    expect(validateEnvironment({ DATABASE_URL: databaseUrl }).PORT).toBe(3002);
    expect(
      validateEnvironment({ DATABASE_URL: databaseUrl, PORT: '4444' }).PORT,
    ).toBe(4444);
  });

  it.each(['', '0', '65536', '3.5', 'abc'])(
    'rejects invalid PORT %s',
    (port) => {
      expect(() =>
        validateEnvironment({ DATABASE_URL: databaseUrl, PORT: port }),
      ).toThrow('PORT');
    },
  );
});
