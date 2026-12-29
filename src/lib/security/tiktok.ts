export const TIKTOK_HANDLE_REGEX = /^[a-z0-9._]{2,24}$/;

export function normalizeTikTokHandle(raw: string): string {
  return raw.trim().replace(/^@+/, "").toLowerCase();
}

export function isValidTikTokHandle(handle: string): boolean {
  return TIKTOK_HANDLE_REGEX.test(handle);
}

export function handleToSyntheticEmail(handle: string): string {
  const normalized = normalizeTikTokHandle(handle);
  return `${normalized}@tiktok.trocacards.app`;
}
