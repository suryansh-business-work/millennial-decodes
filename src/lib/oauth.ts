import { createHash } from 'node:crypto';
import { issueToken } from './auth';
import { col } from './db';
import { env } from './env';
import type { OAuthClient } from './types';
import { UserError, newId, randomToken, sha256 } from './util';

/* OAuth 2.1 for MCP clients such as claude.ai: public clients, authorization code with PKCE (S256), rotating refresh tokens. */

export const RESOURCE = `${env.adminUrl}/mcp`;
export const serverMetadata = {
  issuer: env.adminUrl, authorization_endpoint: `${env.adminUrl}/oauth/authorize`, token_endpoint: `${env.adminUrl}/oauth/token`,
  registration_endpoint: `${env.adminUrl}/oauth/register`, revocation_endpoint: `${env.adminUrl}/oauth/revoke`, response_types_supported: ['code'],
  grant_types_supported: ['authorization_code', 'refresh_token'], code_challenge_methods_supported: ['S256'], token_endpoint_auth_methods_supported: ['none'],
  revocation_endpoint_auth_methods_supported: ['none'], scopes_supported: ['blog'], authorization_response_iss_parameter_supported: true,
};
export const resourceMetadata = { resource: RESOURCE, authorization_servers: [env.adminUrl], scopes_supported: ['blog'], bearer_methods_supported: ['header'], resource_name: 'Millennial Decodes blog' };

const loopback = (u: URL) => u.protocol === 'http:' && ['localhost', '127.0.0.1', '[::1]'].includes(u.hostname);

export async function registerClient(body: { client_name?: unknown; redirect_uris?: unknown }): Promise<OAuthClient> {
  const uris = body.redirect_uris;
  if (!Array.isArray(uris) || !uris.length || uris.length > 10) throw new UserError('redirect_uris is required.');
  for (const u of uris) {
    let p: URL;
    try { p = new URL(String(u)); } catch { throw new UserError('invalid redirect_uri'); }
    if ((p.protocol !== 'https:' && !loopback(p)) || p.hash || p.username) throw new UserError('redirect_uris must use https, or http on localhost.');
  }
  const c: OAuthClient = { _id: newId(), name: String(body.client_name ?? 'MCP client').slice(0, 80), redirectUris: uris.map(String), createdAt: new Date() };
  await (await col.clients()).insertOne(c);
  return c;
}

function redirectAllowed(c: OAuthClient, uri: string): boolean {
  if (c.redirectUris.includes(uri)) return true;
  try { // a local app may use a different port each time
    const a = new URL(uri);
    return loopback(a) && c.redirectUris.some((r) => { const b = new URL(r); return loopback(b) && a.hostname === b.hostname && a.pathname === b.pathname && a.search === b.search; });
  } catch { return false; }
}

export interface AuthRequest { client: OAuthClient; redirectUri: string; state: string | null; challenge: string }

export async function parseAuthRequest(q: URLSearchParams): Promise<AuthRequest> {
  const client = await (await col.clients()).findOne({ _id: q.get('client_id') ?? '' });
  if (!client) throw new UserError('This app is not registered here. Remove the connector and add it again.');
  const redirectUri = q.get('redirect_uri') ?? '';
  if (!redirectAllowed(client, redirectUri)) throw new UserError('The return address does not match the one this app registered.');
  if (q.get('response_type') !== 'code') throw new UserError('Unsupported response_type.');
  const challenge = q.get('code_challenge') ?? '';
  if (q.get('code_challenge_method') !== 'S256' || !/^[\w-]{43}$/.test(challenge)) throw new UserError('PKCE with S256 is required.');
  const resource = q.get('resource');
  if (resource && resource.replace(/\/$/, '') !== RESOURCE && resource.replace(/\/$/, '') !== env.adminUrl) throw new UserError('Unknown resource.');
  return { client, redirectUri, state: q.get('state'), challenge };
}

export async function decide(q: URLSearchParams, userId: string, allow: boolean): Promise<string> {
  const r = await parseAuthRequest(q);
  const to = new URL(r.redirectUri);
  if (r.state !== null) to.searchParams.set('state', r.state);
  to.searchParams.set('iss', env.adminUrl);
  if (!allow) { to.searchParams.set('error', 'access_denied'); return to.href; }
  const code = randomToken();
  await (await col.codes()).insertOne({ _id: sha256(code), clientId: r.client._id, userId, redirectUri: r.redirectUri, challenge: r.challenge, expiresAt: new Date(Date.now() + 120_000) });
  to.searchParams.set('code', code);
  return to.href;
}

export class OAuthError extends Error { constructor(public code: string, message: string) { super(message); } }
const ACCESS_MS = 8 * 3600_000, REFRESH_MS = 90 * 86400_000;

async function tokens(userId: string, clientId: string, name: string, grantId: string) {
  const base = { name, userId, clientId, grantId };
  return {
    access_token: await issueToken({ ...base, kind: 'access' }, ACCESS_MS), token_type: 'Bearer', expires_in: ACCESS_MS / 1000,
    refresh_token: await issueToken({ ...base, kind: 'refresh' }, REFRESH_MS), scope: 'blog',
  };
}

export async function exchange(f: URLSearchParams) {
  const clientId = f.get('client_id') ?? '';
  const client = await (await col.clients()).findOne({ _id: clientId });
  if (!client) throw new OAuthError('invalid_client', 'Unknown client.');
  if (f.get('grant_type') === 'authorization_code') {
    const c = await (await col.codes()).findOneAndDelete({ _id: sha256(f.get('code') ?? '') }); // single use
    const verifier = f.get('code_verifier') ?? '';
    if (!c || c.expiresAt <= new Date() || c.clientId !== clientId || c.redirectUri !== f.get('redirect_uri')
      || createHash('sha256').update(verifier).digest('base64url') !== c.challenge) throw new OAuthError('invalid_grant', 'The code is not valid.');
    return tokens(c.userId, clientId, client.name, newId());
  }
  if (f.get('grant_type') === 'refresh_token') {
    const t = await (await col.tokens()).findOneAndDelete({ _id: sha256(f.get('refresh_token') ?? ''), kind: 'refresh', clientId });
    if (!t || (t.expiresAt && t.expiresAt <= new Date())) throw new OAuthError('invalid_grant', 'The refresh token is not valid.');
    return tokens(t.userId, clientId, client.name, t.grantId ?? newId());
  }
  throw new OAuthError('unsupported_grant_type', 'Use authorization_code or refresh_token.');
}
