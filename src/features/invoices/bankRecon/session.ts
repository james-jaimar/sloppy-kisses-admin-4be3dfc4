/** null shows saved history; an empty session shows nothing without deleting it. */
export function sessionLines<T extends { line_hash: string }>(lines: T[], hashes: string[] | null): T[] {
  if (hashes === null) return lines;
  const selected = new Set(hashes);
  return lines.filter((line) => selected.has(line.line_hash));
}