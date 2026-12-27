import { expect, test, vi } from 'vitest';

test('concurrent callback effects exchange the one-time authorization code once', async () => {
  vi.resetModules();
  const exchange = vi.fn().mockResolvedValue({ access_token: 'returned-access' });
  vi.doMock('oidc-client-ts', () => ({
    UserManager: class {
      signinRedirectCallback = exchange;
    },
    WebStorageStateStore: class {},
  }));
  vi.stubEnv('VITE_OIDC_ISSUER', 'http://localhost:18090');
  try {
    const { finishSigninRedirect } = await import('./oidc');
    const first = finishSigninRedirect(),
      repeated = finishSigninRedirect();
    expect(first).toBe(repeated);
    expect(await first).toEqual({ access_token: 'returned-access' });
    expect(exchange).toHaveBeenCalledTimes(1);
  } finally {
    vi.unstubAllEnvs();
    vi.doUnmock('oidc-client-ts');
  }
});

test.each([
  ['http://localhost:8000', 'wms-platform', true],
  ['http://localhost:8000', 'another-client', false],
  ['http://localhost:18090', 'wms-central', false],
  ['https://login.example.org', 'wms-platform', false],
] as const)(
  'only the local Casdoor profile pins endpoints for %s %s',
  async (issuer, client, local) => {
    vi.resetModules();
    vi.stubEnv('VITE_OIDC_ISSUER', issuer);
    vi.stubEnv('VITE_OIDC_CLIENT_ID', client);
    try {
      const { createUserManager } = await import('./oidc');
      const manager = createUserManager();
      expect(createUserManager()).toBe(manager);
      expect(manager.settings.authority).toBe(issuer);
      expect(manager.settings.disablePKCE).toBe(false);
      if (!local) {
        expect(manager.settings.metadata).toBeUndefined();
        return;
      }
      expect(manager.settings.metadata).toEqual({
        issuer,
        authorization_endpoint: issuer + '/login/oauth/authorize',
        token_endpoint: issuer + '/api/login/oauth/access_token',
        userinfo_endpoint: issuer + '/api/userinfo',
        jwks_uri: issuer + '/.well-known/jwks',
        end_session_endpoint: issuer + '/api/logout',
      });
    } finally {
      vi.unstubAllEnvs();
    }
  },
);
