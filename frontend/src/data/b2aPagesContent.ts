import { Ambassador } from '../types';

const FALLBACK_LOCAL_AVATARS: Record<string, string> = {
  'AMB-LOTUSLIFE': '/images/ambassadors/amb-lotuslife.jpg',
  'AMB-SENVIET': '/images/ambassadors/amb-senviet.jpg',
  'AMB-UEHGREEN': '/images/ambassadors/amb-uehgreen.jpg',
};

/**
 * Resolves ambassador avatar from DB. Uses custom DB avatarUrl when updated;
 * falls back to local Vietnamese portraits when DB holds generic placeholder URLs or empty value.
 */
export function resolveAmbassadorAvatar(
  ambassador: Pick<Ambassador, 'code' | 'avatarUrl'>
): string {
  const raw = ambassador.avatarUrl?.trim() ?? '';
  const isGenericSeedPlaceholder = !raw || raw.includes('images.unsplash.com');
  if (!isGenericSeedPlaceholder) {
    return raw;
  }
  return FALLBACK_LOCAL_AVATARS[ambassador.code] ?? raw;
}
