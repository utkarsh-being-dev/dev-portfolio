/**
 * Tiny visibility gate for animation loops. Each WebGL/canvas effect keeps its
 * own requestAnimationFrame loop; without this they all keep rendering while
 * scrolled far out of view, which is the main source of scroll jank.
 *
 *   const gate = watchOnScreen(el);
 *   loop: if (!gate.state.visible) { raf = requestAnimationFrame(loop); return; }
 *   cleanup: gate.stop();
 */
export function watchOnScreen(el: Element, rootMargin = "120px") {
  const state = { visible: true };
  if (typeof IntersectionObserver === "undefined") return { state, stop() {} };
  const io = new IntersectionObserver(
    (entries) => {
      state.visible = entries[entries.length - 1].isIntersecting;
    },
    { rootMargin }
  );
  io.observe(el);
  return { state, stop: () => io.disconnect() };
}
