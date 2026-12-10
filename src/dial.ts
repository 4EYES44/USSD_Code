/** Android drops everything after a raw # in a tel: URL. */
export function ussdTelUrl(code: string): string {
  return `tel:${code.replaceAll('#', '%23')}`;
}
