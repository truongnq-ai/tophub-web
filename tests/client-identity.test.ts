import { describe, it, expect, vi, beforeEach, afterEach } from 'vitest';

const cookiesGetMock = vi.fn();
const cookiesSetMock = vi.fn();
const headersGetMock = vi.fn();

vi.mock('next/headers', () => ({
  cookies: () => ({
    get: (...args: unknown[]) => cookiesGetMock(...args),
    set: (...args: unknown[]) => cookiesSetMock(...args),
  }),
  headers: () => ({
    get: (...args: unknown[]) => headersGetMock(...args),
  }),
}));

describe('tophub-web Signed Client Identity Bridge', () => {
  const prevSecret = process.env.AUTH_SECRET;

  beforeEach(() => {
    vi.clearAllMocks();
    process.env.AUTH_SECRET = 'shared-bridge-secret-value-for-testing';
  });

  afterEach(() => {
    if (prevSecret === undefined) delete process.env.AUTH_SECRET;
    else process.env.AUTH_SECRET = prevSecret;
  });

  it('creates HttpOnly tophub_client_id cookie when missing and builds signed X-TopHub-Client-Context header', async () => {
    cookiesGetMock.mockReturnValue(undefined);
    headersGetMock.mockImplementation((name: string) =>
      name === 'x-forwarded-for' ? '198.51.100.7, 10.0.0.1' : null,
    );

    const { getSignedClientContextHeaders } = await import('../src/lib/client-identity');
    const hdrs = await getSignedClientContextHeaders();

    expect(hdrs).toBeDefined();
    expect(hdrs?.['X-TopHub-Client-Context']).toBeTruthy();
    expect(cookiesSetMock).toHaveBeenCalledWith(
      'tophub_client_id',
      expect.stringMatching(/^[0-9a-f-]{36}$/i),
      expect.objectContaining({
        httpOnly: true,
        sameSite: 'lax',
        maxAge: 365 * 86400,
      }),
    );

    const [payloadB64] = hdrs!['X-TopHub-Client-Context']!.split('.');
    const parsed = JSON.parse(Buffer.from(payloadB64!, 'base64url').toString('utf8'));
    expect(parsed.client_id).toMatch(/^[0-9a-f-]{36}$/i);
    expect(parsed.ip_hash).toMatch(/^[0-9a-f]{64}$/);
    expect(typeof parsed.ts).toBe('number');
  });

  it('returns undefined cleanly when AUTH_SECRET is unset (backwards-compat test safety)', async () => {
    delete process.env.AUTH_SECRET;
    const { getSignedClientContextHeaders } = await import('../src/lib/client-identity');
    expect(await getSignedClientContextHeaders()).toBeUndefined();
  });
});
