type OnlineEnvironment = Record<string, string | undefined>;

function httpsUrl(value: string | undefined, name: string): URL {
  const url = value ? new URL(value) : null;
  if (!url || url.protocol !== 'https:' || url.username || url.password || url.search || url.hash) {
    throw new Error(`${name} must be an HTTPS URL without credentials, a query or a fragment.`);
  }
  return url;
}

export function readOnlineSettings(env: OnlineEnvironment) {
  const apiUrl = env.VITE_READER_SUPABASE_URL;
  const key = env.VITE_READER_SUPABASE_PUBLISHABLE_KEY;
  const readerUrl = env.VITE_READER_ONLINE_URL;
  if (!apiUrl && !key && !readerUrl) return undefined;
  const api = httpsUrl(apiUrl, 'VITE_READER_SUPABASE_URL');
  if (api.pathname !== '/' || !key?.startsWith('sb_publishable_')) {
    throw new Error('Reader online requires a Supabase project origin and a publishable key.');
  }
  return { origin: api.origin, key, readerUrl: httpsUrl(readerUrl, 'VITE_READER_ONLINE_URL') };
}

export function invitationToken(value: string): string | null {
  const token = value.trim();
  if (/^[a-f0-9]{64}$/.test(token)) return token;
  try {
    const url = new URL(token, window.location.href);
    const fragment = new URLSearchParams(url.hash.slice(1)).get('reading-invite');
    return fragment && /^[a-f0-9]{64}$/.test(fragment) ? fragment : null;
  } catch {
    return null;
  }
}
