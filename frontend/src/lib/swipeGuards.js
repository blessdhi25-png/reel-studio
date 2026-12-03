// When a horizontal drag must NOT be treated as a page swipe: it started in something that handles
// horizontal input itself (form fields, sliders, [data-no-swipe] regions such as the comments panel,
// canvases, any horizontally scrollable strip) or a modal/drawer is open.
function startsInHorizontalScroller(el) {
  for (let node = el; node && node !== document.body; node = node.parentElement) {
    if (node.scrollWidth > node.clientWidth + 4) {
      // A full-screen scroll container IS the page (overflow-y:auto makes overflow-x compute to auto as well).
      // If anything inside it is a few px too wide, treating it as a horizontal scroller would silently
      // disable page swiping for every touch on the screen.
      if (node.clientWidth >= window.innerWidth * 0.95 && node.clientHeight >= window.innerHeight * 0.6) continue;
      const ox = getComputedStyle(node).overflowX;
      if (ox === 'auto' || ox === 'scroll') return true;
    }
  }
  return false;
}

export function shouldIgnoreSwipe(target) {
  if (typeof document === 'undefined' || !(target instanceof Element)) return true;
  if (target.closest('input, textarea, select, [contenteditable="true"], [role="slider"], [data-no-swipe], canvas')) return true;
  // Only a modal that is actually on screen blocks swiping (a hidden/off-screen one must not).
  for (const m of document.querySelectorAll('[aria-modal="true"]')) {
    const r = m.getBoundingClientRect();
    if (r.width > 0 && r.height > 0 && r.right > 0 && r.left < window.innerWidth && getComputedStyle(m).visibility !== 'hidden') return true;
  }
  return startsInHorizontalScroller(target);
}
