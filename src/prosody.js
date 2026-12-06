const normalizeWord = (value) =>
  value
    .replace(/[،۔؟!؛:"'()\-ـ]/g, "")
    .replace(/[\u064B-\u065F\u0670]/g, "")
    .replace(/[کك]/g, "ک")
    .replace(/[يےى]/g, "ی")
    .replace(/[ھہە]/g, "ہ")
    .replace(/[أإآ]/g, "ا")
    .replace(/ؤ/g, "و")
    .replace(/ئ/g, "ی")
    .replace(/\s+/g, "")
    .trim();

const editDistance = (left, right) => {
  const previous = Array.from({ length: right.length + 1 }, (_, index) => index);
  for (let row = 1; row <= left.length; row += 1) {
    let diagonal = previous[0];
    previous[0] = row;
    for (let column = 1; column <= right.length; column += 1) {
      const above = previous[column];
      previous[column] = Math.min(
        previous[column] + 1,
        previous[column - 1] + 1,
        diagonal + (left[row - 1] === right[column - 1] ? 0 : 1),
      );
      diagonal = above;
    }
  }
  return previous[right.length];
};

const findWord = (token, wordsByNormalized) => {
  const normalized = normalizeWord(token);
  return normalized ? wordsByNormalized.get(normalized) : undefined;
};

export const analyzeText = (text, words, bahrs) => {
  const wordsByNormalized = new Map(
    words.map((entry) => [normalizeWord(entry.word), entry]),
  );
  const lines = text
    .split(/\r?\n/)
    .map((line) => line.trim())
    .filter(Boolean)
    .map((line) => {
      const wordsInLine = line
        .split(/\s+/)
        .map((token) => {
          const entry = findWord(token, wordsByNormalized);
          return {
            text: token,
            entry: entry
              ? {
                  word: entry.word,
                  code: entry.code,
                  syllables: entry.syllables,
                  hija: entry.hija,
                  usool: entry.usool,
                  meaning: entry.meaning,
                }
              : null,
          };
        });
      const unknownWords = wordsInLine
        .filter(({ entry }) => !entry)
        .map(({ text: token }) => token);
      const pattern = wordsInLine
        .map(({ entry }) => entry?.code.replace(/[^=-]/g, "") ?? "")
        .join("");

      let candidate = null;
      if (unknownWords.length === 0 && pattern) {
        for (const bahr of bahrs) {
          const bahrPattern = bahr.pattern.replace(/[^=-]/g, "");
          if (!bahrPattern) continue;
          const distance = editDistance(pattern, bahrPattern);
          if (!candidate || distance < candidate.distance) {
            candidate = { bahr, distance, pattern: bahrPattern };
          }
        }
      }

      return {
        text: line,
        words: wordsInLine,
        pattern,
        unknownWords,
        candidate: candidate
          ? {
              name: candidate.bahr.name,
              arkan: candidate.bahr.arkan,
              pattern: candidate.pattern,
              distance: candidate.distance,
              exactMatch: candidate.distance === 0,
            }
          : null,
      };
    });

  return { lines };
};
