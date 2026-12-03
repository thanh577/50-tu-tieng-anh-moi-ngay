const LEADING_PREFIXES = ['một cách ', 'sự ', 'tính ', 'việc '];

function normalizeVietnamese(raw: string): string {
  return raw
    .toLowerCase()
    .normalize('NFC')
    .replace(/[.,!?;:"'“”‘’\-–—]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function expandVariants(phrase: string, out: Set<string>) {
  const cleaned = normalizeVietnamese(phrase);
  if (!cleaned) return;
  out.add(cleaned);

  for (const prefix of LEADING_PREFIXES) {
    if (cleaned.startsWith(prefix)) {
      const stripped = cleaned.slice(prefix.length).trim();
      if (stripped.length >= 2) {
        out.add(stripped);
      }
    }
  }
}

export function isVietnameseMeaningMatch(
  userInput: string,
  targetMeaning: string
): boolean {
  const normalizedInput = normalizeVietnamese(userInput);
  if (!normalizedInput) return false;

  const candidates = new Set<string>();

  // Full meaning (with and without parenthetical notes)
  expandVariants(targetMeaning, candidates);
  const withoutParens = targetMeaning.replace(/\([^)]*\)/g, ' ');
  expandVariants(withoutParens, candidates);

  // Individual synonym segments separated by comma, semicolon, or slash
  const rawSegments = [
    ...targetMeaning.split(/[,;/]/),
    ...withoutParens.split(/[,;/]/),
  ];

  for (const seg of rawSegments) {
    expandVariants(seg, candidates);
  }

  return candidates.has(normalizedInput);
}
