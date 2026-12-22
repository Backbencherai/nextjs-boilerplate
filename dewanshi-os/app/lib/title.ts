/** the name in the browser's tab. The framework writes its own a moment later, so it is looked after until it is let go */
export function keepTitle(t: string): () => void {
  const set = () => {
    if (document.title !== t) document.title = t;
  };
  set();
  const mo = new MutationObserver(set);
  mo.observe(document.head, { childList: true, subtree: true, characterData: true });
  return () => mo.disconnect();
}
