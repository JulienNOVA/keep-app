export function normalizeText(value) {
  return String(value || '')
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .trim();
}

export class LocalSearchAdapter {
  search(memories, rawQuery) {
    const query = normalizeText(rawQuery);
    if (!query) return memories;
    const terms = query.split(/\s+/).filter(Boolean);

    return memories
      .map((memory) => {
        const title = normalizeText(memory.title);
        const body = normalizeText(memory.originalText);
        const desc = normalizeText(memory.description);
        const extracted = normalizeText(memory.extractedText);
        const url = normalizeText(memory.metadata?.url);
        const tags = normalizeText((memory.metadata?.tags || []).join(' '));
        const haystack = `${title} ${body} ${desc} ${extracted} ${url} ${tags}`;

        const allMatch = terms.every((term) => haystack.includes(term));
        if (!allMatch) return null;

        let score = 0;
        for (const term of terms) {
          if (title.includes(term)) score += 5;
          if (tags.includes(term)) score += 3;
          if (desc.includes(term) || url.includes(term)) score += 2;
          if (body.includes(term) || extracted.includes(term)) score += 1;
        }
        return { memory, score };
      })
      .filter(Boolean)
      .sort((a, b) => b.score - a.score || b.memory.updatedAt.localeCompare(a.memory.updatedAt))
      .map((entry) => entry.memory);
  }
}
