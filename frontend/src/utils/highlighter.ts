export function highlightText(text: string, query: string): string {
  if (!query.trim()) {
    return text;
  }

  const words = query.toLowerCase().split(/\s+/).filter(w => w.length > 2);
  let highlighted = text;

  for (const word of words) {
    const regex = new RegExp(`\\b(${word})\\b`, 'gi');
    highlighted = highlighted.replace(regex, '<mark class="bg-yellow-200 px-1 rounded">$1</mark>');
  }

  return highlighted;
}

export function truncateText(text: string, maxLength: number = 200): string {
  if (text.length <= maxLength) {
    return text;
  }

  return text.slice(0, maxLength) + '...';
}
