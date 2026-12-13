import { storage } from './storage';

// An unsent Remotes message, kept per user and thread.
function key(userId: string | number, thread: string): string {
  return `devnull.remote-draft.${userId}.${thread}`;
}

export function remoteDraft(userId: string | number | undefined, thread: string): string {
  return userId === undefined ? '' : (storage.getString(key(userId, thread)) ?? '');
}

export function keepRemoteDraft(userId: string | number | undefined, thread: string, text: string): void {
  if (userId === undefined) {
    return;
  }

  if (text.trim() === '') {
    storage.remove(key(userId, thread));
  } else {
    storage.set(key(userId, thread), text);
  }
}
