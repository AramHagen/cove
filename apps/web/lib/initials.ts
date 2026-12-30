/** Up to two initials for an avatar: "Aram Hagen" → "AH", "cher" → "C". */
export function initials(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  const picked = words.length > 1 ? [words[0], words.at(-1) ?? ''] : words;
  return picked.map((word) => word[0]?.toUpperCase() ?? '').join('');
}
