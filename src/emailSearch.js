const SEARCH_STOP_WORDS = new Set([
  'a', 'about', 'an', 'and', 'are', 'by', 'did', 'do', 'email', 'emails', 'find', 'for', 'from',
  'have', 'in', 'is', 'latest', 'last', 'look', 'mail', 'me', 'message', 'messages', 'my', 'newest',
  'of', 'on', 'open', 'please', 'read', 'recent', 'search', 'send', 'sent', 'show', 'summarise',
  'summarize', 'summary', 'the', 'this', 'to', 'what', 'with', 'yesterday',
]);

export function normalizeEmailText(value) {
  return String(value || '')
    .replace(/([a-z0-9])['’]s\b/gi, '$1')
    .normalize('NFD').replace(/[\u0300-\u036f]/g, '')
    .toLowerCase().replace(/[^a-z0-9@.]+/g, ' ').replace(/\s+/g, ' ')
    .split(' ').map(word => word.replace(/^\.+|\.+$/g, '')).filter(Boolean).join(' ').trim();
}

function phraseInText(text, phrase) {
  return Boolean(phrase) && (` ${text} `).includes(` ${phrase} `);
}

export function senderEmailsForCommand(command, emails) {
  const normalized = normalizeEmailText(command);
  const words = new Set(normalized.split(' '));
  const groups = new Map();
  for (const email of emails) {
    const key = normalizeEmailText(email.email) || normalizeEmailText(email.name);
    if (!groups.has(key)) groups.set(key, { name: normalizeEmailText(email.name), address: normalizeEmailText(email.email), emails: [] });
    groups.get(key).emails.push(email);
  }
  const scored = [];
  for (const group of groups.values()) {
    const nameWords = group.name.split(' ').filter(word => word.length > 1 && !['mr', 'mrs', 'ms', 'dr', 'prof'].includes(word));
    let score = 0;
    if (phraseInText(normalized, group.address)) score = 1000 + group.address.length;
    else if (phraseInText(normalized, group.name)) score = 500 + nameWords.length;
    else {
      const overlap = nameWords.filter(word => words.has(word)).length;
      if (overlap) score = overlap * 10;
    }
    if (score) scored.push({ ...group, score });
  }
  if (!scored.length) return [];
  const bestScore = Math.max(...scored.map(match => match.score));
  const bestKeys = new Set(scored.filter(match => match.score === bestScore).map(match => normalizeEmailText(match.address) || match.name));
  return emails.filter(email => bestKeys.has(normalizeEmailText(email.email) || normalizeEmailText(email.name)));
}

export function searchTermsForCommand(command) {
  return normalizeEmailText(command).split(' ').filter(word => word && !SEARCH_STOP_WORDS.has(word));
}

export function emailsMatchingSenderContext(command, senderMatches) {
  const senderTerms = new Set(senderMatches.flatMap(email => {
    const nameWords = normalizeEmailText(email.name).split(' ');
    const address = normalizeEmailText(email.email);
    return [address, ...nameWords, ...address.split(/[^a-z0-9]+/).filter(Boolean)];
  }));
  const contextTerms = searchTermsForCommand(command).filter(term => !senderTerms.has(term));
  return contextTerms.length ? relevantEmailsForCommand(contextTerms.join(' '), senderMatches) : senderMatches;
}

export function relevantEmailsForCommand(command, emails) {
  const terms = searchTermsForCommand(command);
  if (!terms.length) return [];
  const phrase = terms.join(' ');
  return emails.map((email, index) => {
    const name = normalizeEmailText(email.name);
    const address = normalizeEmailText(email.email);
    const subject = normalizeEmailText(email.subject);
    const preview = normalizeEmailText(email.preview);
    const body = normalizeEmailText(email.body);
    const category = normalizeEmailText(email.category);
    let score = phraseInText(subject, phrase) ? 16 : 0;
    if (phraseInText(name, phrase)) score += 14;
    if (address.includes(phrase)) score += 12;
    if (phraseInText(preview, phrase)) score += 8;
    let covered = 0;
    for (const term of terms) {
      let matched = false;
      if (phraseInText(name, term)) { score += 8; matched = true; }
      if (address.includes(term)) { score += 6; matched = true; }
      if (subject.includes(term)) { score += 8; matched = true; }
      if (preview.includes(term)) { score += 4; matched = true; }
      if (body.includes(term)) { score += 2; matched = true; }
      if (category.includes(term)) { score += 1; matched = true; }
      if (matched) covered += 1;
    }
    return { email, index, score, coverage: covered / terms.length };
  }).filter(match => match.score > 0 && match.coverage >= 0.5)
    .sort((a, b) => b.score - a.score || a.index - b.index)
    .map(match => match.email);
}

export function emailPreview(email, maxLength = 150) {
  const content = String(email.preview || email.body || '').replace(/\s+/g, ' ').trim();
  return content.length > maxLength ? `${content.slice(0, maxLength).trimEnd()}…` : content;
}
