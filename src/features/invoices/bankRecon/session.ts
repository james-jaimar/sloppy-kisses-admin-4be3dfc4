/** Only the current upload is visible; no upload means an empty workspace. */
export function sessionLines<T extends { line_hash: string }>(lines: T[], hashes: string[] | null): T[] {
  if (!hashes?.length) return [];
  const selected = new Set(hashes);
  return lines.filter((line) => selected.has(line.line_hash));
}