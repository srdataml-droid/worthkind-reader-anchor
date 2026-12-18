import { createClient } from '@supabase/supabase-js';
import { invitationToken, type readOnlineSettings } from './settings';
import './sessions.css';

type Settings = NonNullable<ReturnType<typeof readOnlineSettings>>;
type Room = { id: string; book: string; reading: string; starts_at: string; link: string | null; is_host: boolean };
type Message = { id: string; name: string; body: string; sent_at: string };
type Profile = { full_name: string; username: string };
type Panel = 'signin' | 'register' | 'verify' | 'forgot' | 'recovery-code' | 'new-password' | 'profile' | 'account' | 'rooms' | 'create' | 'join' | 'room';

const PAGE_SIZE = 40;
const dateFormat = new Intl.DateTimeFormat(undefined, { dateStyle: 'medium', timeStyle: 'short' });
const MAX_MESSAGES = 120;
const emailInput = '<label>Email <input name="email" type="email" maxlength="254" required autocomplete="email"></label>';
const nameInput = '<label>Full name <input name="name" maxlength="80" required autocomplete="name"></label>';
const usernameInput = '<label>Username <input name="username" minlength="3" maxlength="24" pattern="[A-Za-z0-9_]{3,24}" required autocomplete="username" autocapitalize="none" spellcheck="false"></label>';
const passwordInput = '<label>Password <input name="password" type="password" minlength="12" maxlength="128" required autocomplete="new-password"></label>';
const currentPassword = '<label>Password <input name="password" type="password" maxlength="128" required autocomplete="current-password"></label>';
const codeInput = '<label>Email code <input name="code" inputmode="numeric" pattern="[0-9]{6,10}" autocomplete="one-time-code" required></label>';

function button(label: string, action: string, primary = false): string {
  return `<button class="button button-${primary ? 'primary' : 'secondary'}" type="button" data-online-action="${action}">${label}</button>`;
}

function form(task: string, label: string, fields: string): string {
  return `<form class="online-form" data-task="${task}">${fields}<button class="button button-primary" type="submit">${label}</button></form>`;
}

function item<K extends keyof HTMLElementTagNameMap>(tag: K, text: string): HTMLElementTagNameMap[K] {
  const element = document.createElement(tag);
  element.textContent = text;
  return element;
}

function safeReadingUrl(input: string): string {
  if (!input) return '';
  try {
    const url = new URL(input);
    if (url.protocol === 'https:' && url.hostname && !url.username && !url.password) return url.href;
  } catch { /* Report a form error for invalid links. */ }
  throw new Error('Use an HTTPS link for the reading material.');
}

export function mountReadingSessions(root: HTMLElement, settings: Settings) {
  const client = createClient(settings.origin, settings.key, {
    auth: { detectSessionInUrl: false, autoRefreshToken: false, storageKey: 'worthkind-reader-online-auth' },
  });
  let panel: Panel = 'signin';
  let room: Room | undefined;
  let active = false;
  let pending = false;
  let email = '';
  let profile: Profile | undefined;
  let accountEmail = '';
  let browsingOlder = false;
  let invite = '';
  let roomOffset = 0;
  let messages: Message[] = [];
  let olderAvailable = false;
  let readingDiscussion = false;
  let generation = 0;
  let timer: number | undefined;
  let draft: { id: string; text: string } | undefined;
  let creation: { id: string; fields: string } | undefined;
  const status = item('p', '');
  status.className = 'online-status';
  status.setAttribute('role', 'status');
  const content = document.createElement('div');
  root.replaceChildren(status, content);

  async function rpc<T>(name: string, params: Record<string, unknown>): Promise<T> {
    const result = await client.rpc(name, params);
    if (result.error) {
      const allowed = ['42501', '22023', 'P0001'];
      throw new Error(allowed.includes(result.error.code) ? result.error.message : 'Reader could not complete that request. Try again.');
    }
    return result.data as T;
  }

  async function perform(work: () => Promise<void>) {
    if (pending || !active) return;
    pending = true;
    status.textContent = 'Working…';
    content.setAttribute('aria-busy', 'true');
    for (const control of content.querySelectorAll<HTMLButtonElement>('button')) control.disabled = true;
    try {
      await work();
      if (status.textContent === 'Working…') status.textContent = '';
    } catch (error) {
      status.textContent = error instanceof Error ? error.message : 'Reader could not connect. Try again.';
    } finally {
      pending = false;
      content.removeAttribute('aria-busy');
      for (const control of content.querySelectorAll<HTMLButtonElement>('button')) control.disabled = false;
    }
  }

  function show(next: Panel, html: string) {
    panel = next;
    generation += 1;
    content.innerHTML = html;
  }

  function prefill(name: string, value: string) {
    const input = content.querySelector<HTMLInputElement>(`input[name="${name}"]`);
    if (input) input.value = value;
  }

  function showSignIn() {
    show('signin', '<h2>Sign in</h2><p>Your personal library stays on this device. Sign in for reading sessions.</p>' +
      form('signin', 'Sign in', emailInput + currentPassword) +
      `<div class="online-actions">${button('Create account', 'register')}${button('Forgot password?', 'forgot')}${button('Verify email', 'verify-email')}</div>`);
    prefill('email', email);
  }

  function showRegister() {
    show('register', '<h2>Create an account</h2><p>Choose a username of 3 to 24 letters, numbers or underscores and a password of at least 12 characters.</p>' +
      form('register', 'Create account', nameInput + usernameInput + emailInput + passwordInput) + button('Back to sign in', 'change-email'));
  }

  function showVerify() {
    show('verify', '<h2>Verify your email</h2>' + form('verify', 'Verify email', codeInput) +
      `<div class="online-actions">${button('Send a new code', 'resend')}${button('Back to sign in', 'change-email')}</div>`);
  }

  function showForgot() {
    show('forgot', '<h2>Reset password</h2>' + form('forgot', 'Send recovery code', emailInput) + button('Back to sign in', 'change-email'));
    prefill('email', email);
  }

  function showRecoveryCode() {
    show('recovery-code', '<h2>Verify recovery code</h2>' + form('recovery-code', 'Verify code', codeInput) +
      `<div class="online-actions">${button('Send a new code', 'resend-recovery')}${button('Back to sign in', 'change-email')}</div>`);
  }

  function showNewPassword() {
    show('new-password', '<h2>Choose a new password</h2><p>Use at least 12 characters.</p>' + form('new-password', 'Save password', passwordInput));
  }

  function showProfile(name = '', username = '') {
    show('profile', '<h2>Choose your profile</h2><p>Your username identifies you in discussions. Your full name and email are not shared with session members.</p>' +
      form('profile', 'Save profile', nameInput + usernameInput) + button('Sign out', 'signout'));
    prefill('name', name);
    prefill('username', username);
  }

  function showAccount() {
    if (!profile) return;
    show('account', button('Back to sessions', 'rooms') + '<h2>Your account</h2><div data-account></div>' +
      '<p>Deleting your account permanently removes your online profile, messages and sessions you host. Your offline books are unaffected.</p>' +
      form('delete-account', 'Delete my online account', currentPassword + '<label><input type="checkbox" name="confirm" required> I understand that online account deletion is permanent.</label>'));
    content.querySelector('[data-account]')?.append(item('p', profile.full_name), item('p', '@' + profile.username), item('p', accountEmail));
  }

  async function showRooms() {
    room = undefined;
    roomOffset = 0;
    show('rooms', `<div class="online-actions">${button('Create a session', 'create', true)}
      ${button('Join with an invite', 'join')}${button('Account', 'account')}${button('Sign out', 'signout')}</div>
      <ul class="online-rooms" aria-label="Your reading sessions"></ul><div class="online-actions" data-room-pages></div>`);
    await fetchRooms();
  }

  async function fetchRooms() {
    const rows = await rpc<Room[]>('reader_list_sessions', { page_offset: roomOffset });
    const list = content.querySelector<HTMLUListElement>('.online-rooms');
    if (!list) return;
    const fragment = document.createDocumentFragment();
    for (const entry of rows) {
      const link = item('button', entry.book);
      link.type = 'button';
      link.className = 'button button-secondary';
      link.dataset.onlineAction = 'open';
      link.dataset.id = entry.id;
      const li = document.createElement('li');
      li.append(link, item('span', dateFormat.format(new Date(entry.starts_at))));
      fragment.append(li);
    }
    if (!roomOffset && rows.length === 0) fragment.append(item('li', 'You haven’t joined any sessions yet.'));
    list.append(fragment);
    roomOffset += rows.length;
    const pages = content.querySelector<HTMLElement>('[data-room-pages]');
    if (pages) pages.innerHTML = rows.length === PAGE_SIZE ? button('More sessions', 'more-rooms') : '';
  }

  function showCreate() {
    show('create', button('Back to sessions', 'rooms') + '<h2>Create a session</h2>' +
      form('create', 'Create session',
        '<label>Book <input name="book" maxlength="180" required></label>' +
        '<label>Chapter or passage <input name="reading" maxlength="400" required></label>' +
        '<label>Start time on this device <input name="start" type="datetime-local" required></label>' +
        '<label>Reading link, optional <input name="link" type="url" maxlength="1200"></label>'));
  }

  function showJoin() {
    const field = invite ? '' : '<label>Invite link <input name="invite" required autocomplete="off" spellcheck="false"></label>';
    show('join', button('Back to sessions', 'rooms') + '<h2>Join a session</h2>' + form('join', 'Join session', field));
  }

  async function openRoom(id: string) {
    const [entry] = await rpc<Room[]>('reader_session_details', { session: id });
    if (!entry) throw new Error('This reading session is unavailable.');
    room = entry;
    messages = [];
    olderAvailable = true;
    browsingOlder = false;
    draft = undefined;
    show('room', button('Back to sessions', 'rooms') + '<div data-room-description></div>' +
      (entry.is_host ? `<div class="online-actions">${button('Generate invite link', 'invite')}
        ${button('Disable invite link', 'revoke')}</div><div data-invite-link></div>` : '') +
      `<h2>Discussion</h2><div class="online-actions" data-discussion-actions>${button('Refresh', 'refresh')}</div>
        <ol class="online-messages" aria-label="Discussion messages"></ol>` +
      form('message', 'Post reply', '<label>Message <textarea name="message" maxlength="2000" rows="3" required></textarea></label>'));
    const description = content.querySelector<HTMLElement>('[data-room-description]')!;
    description.append(item('h2', entry.book), item('p', entry.reading), item('p', dateFormat.format(new Date(entry.starts_at))));
    if (entry.link) {
      try {
        const link = item('a', 'Open reading material');
        link.href = safeReadingUrl(entry.link);
        link.target = '_blank';
        link.rel = 'noopener noreferrer';
        description.append(link);
      } catch { /* Older or malformed links are never rendered. */ }
    }
    await refreshDiscussion();
  }

  async function refreshDiscussion(older = false) {
    if (readingDiscussion) return;
    readingDiscussion = true;
    try { await fetchDiscussion(older); }
    finally { readingDiscussion = false; }
  }

  async function fetchDiscussion(older: boolean) {
    if (!room || panel !== 'room') return;
    const epoch = generation;
    const oldest = older ? messages[0] : undefined;
    const rows = await rpc<Message[]>('reader_list_messages', {
      session: room.id, before_time: oldest?.sent_at ?? null, before_id: oldest?.id ?? null,
    });
    if (epoch !== generation || !active) return;
    const known = new Set(messages.map(message => message.id));
    const added = rows.filter(message => !known.has(message.id)).reverse();
    if (older) {
      browsingOlder = true;
      messages = [...added, ...messages].slice(0, MAX_MESSAGES);
      olderAvailable = rows.length === PAGE_SIZE;
    }
    else {
      if (!messages.length || added.length === PAGE_SIZE) {
        messages = added;
        olderAvailable = rows.length === PAGE_SIZE;
      }
      else messages = [...messages, ...added].slice(-MAX_MESSAGES);
    }
    const list = content.querySelector<HTMLOListElement>('.online-messages')!;
    if (list.childElementCount === 0 || added.length > 0) {
      const fragment = document.createDocumentFragment();
      for (const message of messages) {
        const li = document.createElement('li');
        const time = item('time', dateFormat.format(new Date(message.sent_at)));
        time.dateTime = message.sent_at;
        li.append(item('strong', message.name), time, item('p', message.body));
        fragment.append(li);
      }
      if (messages.length === 0) fragment.append(item('li', 'Start the discussion when you’re ready.'));
      list.replaceChildren(fragment);
    }
    const actions = content.querySelector<HTMLElement>('[data-discussion-actions]')!;
    const previous = actions.querySelector('[data-online-action="older"]');
    if (olderAvailable && !previous) actions.insertAdjacentHTML('afterbegin', button('Earlier messages', 'older'));
    if (!olderAvailable) previous?.remove();
  }

  function validateProfile(name: string, username: string) {
    if (!name || name.length > 80 || !/^[a-z0-9_]{3,24}$/.test(username)) {
      throw new Error('Enter a full name and a valid username.');
    }
  }

  function validatePassword(password: string) {
    if (password.length < 12 || password.length > 128 || new TextEncoder().encode(password).length > 72) {
      throw new Error('Use a password of at least 12 characters and no more than 72 bytes.');
    }
  }

  async function resendVerification(address: string) {
    if (!address) throw new Error('Enter your email on the sign-in screen first.');
    const { error } = await client.auth.resend({ type: 'signup', email: address });
    if (error) throw new Error('Could not request a verification code. Try again in a minute.');
    email = address;
    showVerify();
    status.textContent = 'If your account awaits verification, check your email for a code.';
  }

  async function sendRecovery(address: string) {
    const { error } = await client.auth.resetPasswordForEmail(address);
    if (error) throw new Error('Could not request a recovery code. Try again in a minute.');
    email = address;
    showRecoveryCode();
    status.textContent = 'If the account exists, check your email for the recovery code.';
  }

  async function enter() {
    const { data, error } = await client.auth.getUser();
    if (error || !data.user?.email_confirmed_at) {
      await client.auth.signOut({ scope: 'local' });
      showSignIn();
      throw new Error('Verify your email and sign in again.');
    }
    accountEmail = data.user.email ?? '';
    const [existing] = await rpc<Profile[]>('reader_my_profile', {});
    profile = existing;
    if (!profile) {
      const metadata = data.user.user_metadata;
      const name = typeof metadata.full_name === 'string' ? metadata.full_name.trim() : '';
      const username = typeof metadata.username === 'string' ? metadata.username.toLowerCase().trim() : '';
      if (name && name.length <= 80 && /^[a-z0-9_]{3,24}$/.test(username)) {
        try {
          [profile] = await rpc<Profile[]>('reader_claim_profile', { display_name: name, requested_username: username });
        } catch (error) {
          showProfile(name, username);
          throw error;
        }
      }
      if (!profile) { showProfile(name, username); return; }
    }
    if (invite) showJoin();
    else await showRooms();
  }

  content.addEventListener('submit', event => {
    if (!(event.target instanceof HTMLFormElement)) return;
    event.preventDefault();
    const submitted = event.target;
    const fields = new FormData(submitted);
    const field = (key: string) => String(fields.get(key) ?? '').trim();
    const password = String(fields.get('password') ?? '');
    void perform(async () => {
      switch (submitted.dataset.task) {
        case 'register': {
          const name = field('name'), username = field('username').toLowerCase();
          validateProfile(name, username);
          validatePassword(password);
          email = field('email');
          const { data, error } = await client.auth.signUp({ email, password, options: { data: { full_name: name, username } } });
          if (error) throw new Error('Could not create your account. Check your email and password or try again later.');
          submitted.reset();
          if (data.session) {
            await client.auth.signOut({ scope: 'local' });
            throw new Error('Email verification must be enabled on the Reader server.');
          }
          showVerify();
          status.textContent = 'Check your email for the verification code.';
          break;
        }
        case 'signin': {
          email = field('email');
          const { error } = await client.auth.signInWithPassword({ email, password });
          if (error) throw new Error('Could not sign in. Check your email and password, or verify your email.');
          submitted.reset();
          await enter();
          break;
        }
        case 'forgot': await sendRecovery(field('email')); break;
        case 'recovery-code': {
          const { error } = await client.auth.verifyOtp({ email, token: field('code'), type: 'recovery' });
          if (error) throw new Error('The recovery code is invalid or expired.');
          showNewPassword();
          break;
        }
        case 'new-password': {
          validatePassword(password);
          const { error } = await client.auth.updateUser({ password });
          if (error) throw new Error('Could not update your password. Choose a different password or request a new code.');
          const result = await client.auth.signOut({ scope: 'global' });
          if (result.error) throw new Error('Password changed, but other sessions could not be revoked. Try signing out.');
          showSignIn();
          status.textContent = 'Password updated. Sign in with your new password.';
          break;
        }
        case 'profile': {
          const name = field('name'), username = field('username').toLowerCase();
          validateProfile(name, username);
          [profile] = await rpc<Profile[]>('reader_claim_profile', { display_name: name, requested_username: username });
          await enter();
          break;
        }
        case 'delete-account': {
          if (!fields.has('confirm') || !accountEmail || !window.confirm('Permanently delete your online account?')) return;
          const { error } = await client.auth.signInWithPassword({ email: accountEmail, password });
          if (error) throw new Error('Incorrect password. Your account was not deleted.');
          await rpc('reader_delete_account', {});
          await client.auth.signOut({ scope: 'local' });
          profile = undefined;
          accountEmail = '';
          email = '';
          invite = '';
          room = undefined;
          messages = [];
          showSignIn();
          status.textContent = 'Your online account was deleted.';
          break;
        }
        case 'verify': {
          const { error } = await client.auth.verifyOtp({ email, token: field('code'), type: 'signup' });
          if (error) throw new Error('The code is invalid or expired. Check it or request a new code.');
          email = '';
          await enter();
          break;
        }
        case 'create': {
          const start = new Date(field('start'));
          if (!Number.isFinite(start.getTime()) || start.getTime() <= Date.now()) throw new Error('Choose a future start time.');
          const info = { book_name: field('book'), reading_text: field('reading'), start_time: start.toISOString(),
            material_link: safeReadingUrl(field('link')) };
          if (!info.book_name || !info.reading_text) throw new Error('Enter the book and what to read.');
          const key = JSON.stringify(info);
          if (creation?.fields !== key) creation = { fields: key, id: crypto.randomUUID() };
          const id = await rpc<string>('reader_create_session', { session: creation.id, ...info });
          await openRoom(id);
          creation = undefined;
          break;
        }
        case 'join': {
          const token = invite || invitationToken(field('invite'));
          if (!token) throw new Error('Enter a valid invite link.');
          const id = await rpc<string>('reader_join_session', { token });
          if (invite && invitationToken(location.href)) {
            const clean = new URL(location.href);
            clean.hash = '';
            history.replaceState(null, '', clean);
          }
          invite = '';
          await openRoom(id);
          break;
        }
        case 'message': {
          const body = field('message');
          if (!room || !body) throw new Error('Enter a message.');
          if (draft?.text !== body) draft = { text: body, id: crypto.randomUUID() };
          await rpc('reader_post_message', { session: room.id, message_id: draft.id, message_text: body });
          submitted.reset();
          draft = undefined;
          if (browsingOlder) {
            browsingOlder = false;
            messages = [];
            content.querySelector('.online-messages')?.replaceChildren();
          }
          await refreshDiscussion();
          break;
        }
      }
    });
  });

  content.addEventListener('click', event => {
    const target = (event.target as Element).closest<HTMLButtonElement>('[data-online-action]');
    if (!target) return;
    void perform(async () => {
      switch (target.dataset.onlineAction) {
        case 'change-email': showSignIn(); break;
        case 'register': showRegister(); break;
        case 'forgot': showForgot(); break;
        case 'verify-email': {
          const address = content.querySelector<HTMLInputElement>('input[name="email"]')?.value.trim();
          if (!address) throw new Error('Enter your email first.');
          await resendVerification(address);
          break;
        }
        case 'resend': await resendVerification(email); break;
        case 'resend-recovery': await sendRecovery(email); break;
        case 'account': showAccount(); break;
        case 'rooms': await showRooms(); break;
        case 'more-rooms': await fetchRooms(); break;
        case 'create': creation = undefined; showCreate(); break;
        case 'join': showJoin(); break;
        case 'open': if (target.dataset.id) await openRoom(target.dataset.id); break;
        case 'refresh':
          if (browsingOlder) {
            browsingOlder = false;
            messages = [];
            content.querySelector('.online-messages')?.replaceChildren();
          }
          await refreshDiscussion(); break;
        case 'older': await refreshDiscussion(true); break;
        case 'invite': {
          if (!room) break;
          const token = await rpc<string>('reader_make_invite', { session: room.id });
          const url = new URL(settings.readerUrl);
          url.hash = new URLSearchParams({ 'reading-invite': token }).toString();
          const label = item('label', 'Private invite link');
          const input = document.createElement('input');
          input.readOnly = true;
          input.value = url.href;
          label.append(input);
          const linkBox = content.querySelector('[data-invite-link]');
          linkBox?.replaceChildren(label, item('p', 'Expires in seven days. Generating a new link replaces this one.'));
          input.focus();
          input.select();
          try {
            await navigator.clipboard.writeText(url.href);
            status.textContent = 'Invite link copied.';
          } catch { status.textContent = 'The invite link is ready to copy.'; }
          break;
        }
        case 'revoke': {
          if (!room) break;
          await rpc('reader_revoke_invite', { session: room.id });
          content.querySelector('[data-invite-link]')?.replaceChildren();
          status.textContent = 'Invite link disabled. People who already joined still have access.';
          break;
        }
        case 'signout': {
          const { error } = await client.auth.signOut({ scope: 'local' });
          if (error) throw new Error('Could not sign out. Try again.');
          email = '';
          accountEmail = '';
          profile = undefined;
          room = undefined;
          invite = '';
          messages = [];
          showSignIn();
          break;
        }
      }
    });
  });

  // Supabase calls auth listeners while its lock is held. Defer any subsequent calls.
  client.auth.onAuthStateChange(event => {
    if (event !== 'SIGNED_OUT') return;
    window.setTimeout(() => {
      if (!active || pending) return;
      room = undefined;
      messages = [];
      profile = undefined;
      accountEmail = '';
      showSignIn();
    }, 0);
  });

  return {
    activate() {
      if (active) return;
      active = true;
      invite = invitationToken(location.href) ?? '';
      void client.auth.startAutoRefresh();
      void perform(async () => {
        const { data, error } = await client.auth.getSession();
        if (error) throw new Error('Reader could not restore the online sign-in. Try reopening Online.');
        if (data.session) await enter();
        else showSignIn();
      });
      timer = window.setInterval(() => {
        if (!document.hidden && !pending && !browsingOlder && room && panel === 'room') {
          void refreshDiscussion().catch(() => { status.textContent = 'Discussion could not refresh. Try Refresh when you’re connected.'; });
        }
      }, 15_000);
    },
    deactivate() {
      if (!active) return;
      active = false;
      generation += 1;
      if (timer !== undefined) window.clearInterval(timer);
      void client.auth.stopAutoRefresh();
    },
  };
}
