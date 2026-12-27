import { UserManager, WebStorageStateStore, type User } from 'oidc-client-ts';

// 仅本机固定版本的 Casdoor 使用已核对的公开端点。密钥仍由提供方轮换。
const localIssuer = 'http://localhost:8000';
const localMetadata = {
  issuer: localIssuer,
  authorization_endpoint: localIssuer + '/login/oauth/authorize',
  token_endpoint: localIssuer + '/api/login/oauth/access_token',
  userinfo_endpoint: localIssuer + '/api/userinfo',
  jwks_uri: localIssuer + '/.well-known/jwks',
  end_session_endpoint: localIssuer + '/api/logout',
};

let manager: UserManager | undefined;
let signinCallback: Promise<User> | undefined;

/** React重复执行effect时共享同一次授权码交换；一次性code不能被第二次消费。 */
export function finishSigninRedirect(): Promise<User> {
  signinCallback ??= createUserManager().signinRedirectCallback();
  return signinCallback;
}

export function issuerConfigured(): boolean {
  return Boolean(import.meta.env.VITE_OIDC_ISSUER);
}

export function createUserManager(): UserManager {
  const issuer = import.meta.env.VITE_OIDC_ISSUER;
  if (!issuer) {
    throw new Error('未配置 VITE_OIDC_ISSUER');
  }
  const clientId = import.meta.env.VITE_OIDC_CLIENT_ID || 'wms-platform';
  const local = issuer === localIssuer && clientId === 'wms-platform';
  manager ??= new UserManager({
    authority: issuer,
    client_id: clientId,
    metadata: local ? localMetadata : undefined,
    redirect_uri: `${window.location.origin}/callback`,
    post_logout_redirect_uri: window.location.origin,
    response_type: 'code',
    scope: 'openid profile',
    userStore: new WebStorageStateStore({ store: window.sessionStorage }),
  });
  return manager;
}
