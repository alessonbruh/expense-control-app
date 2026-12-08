const TYPING_TAGS = ['INPUT', 'TEXTAREA', 'SELECT'];

export function shouldIgnoreShortcut(e: KeyboardEvent): boolean {
  if (e.ctrlKey || e.metaKey || e.altKey || e.repeat) return true;
  if (document.body.classList.contains('overflow-hidden')) return true;
  const target = e.target as HTMLElement | null;
  return (
    !!target &&
    (target.isContentEditable || TYPING_TAGS.includes(target.tagName))
  );
}
