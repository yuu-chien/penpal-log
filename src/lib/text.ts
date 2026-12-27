export function toSingleLine(text: string): string {
  return text.trim().replace(/\s*[\r\n]+\s*/g, ' ');
}

// Trimmed, because the form schemas trim before they check the length
export function textLength(text: string): number {
  return text.trim().length;
}
