/** Lower case without accents, so "Özsu" and "ozsu" read the same. */
function plain(text: string): string {
  return text.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase()
}

/** Whether a name contains the typed text, ignoring accents and case. */
export function nameIncludes(name: string, text: string): boolean {
  return plain(name).includes(plain(text))
}
