export function enableDrag(canStart, select, drop) {
  let drag;
  document.addEventListener("pointerdown", (e) => {
    if (!e.isPrimary || e.button !== 0) return;
    const square = e.target.closest("main .board button");
    const from = square?.ariaLabel;
    if (!from || !canStart(from)) return;
    drag = {
      id: e.pointerId,
      x: e.clientX,
      y: e.clientY,
      from,
      width: square.offsetWidth,
    };
  });
  document.addEventListener("pointermove", (e) => {
    if (drag?.id !== e.pointerId) return;
    if (!drag.ghost) {
      if (Math.hypot(e.clientX - drag.x, e.clientY - drag.y) < 6) return;
      if (!canStart(drag.from)) return finish();
      document.body.setPointerCapture(e.pointerId);
      select(drag.from);
      const source = document.querySelector(
        'main [aria-label="' + drag.from + '"] svg',
      );
      drag.source = source;
      drag.ghost = source.cloneNode(true);
      drag.ghost.classList.add("floating");
      drag.ghost.style.width = drag.width + "px";
      source.style.opacity = 0.25;
      document.body.append(drag.ghost);
    }
    drag.ghost.style.left = e.clientX + "px";
    drag.ghost.style.top = e.clientY + "px";
    drag.target?.classList.remove("landing");
    drag.target = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest("main .board button");
    drag.target?.classList.add("landing");
  });
  function finish() {
    if (!drag) return;
    drag.ghost?.remove();
    if (drag.source) drag.source.style.opacity = "";
    drag.target?.classList.remove("landing");
    drag = null;
  }
  document.addEventListener("pointerup", (e) => {
    if (drag?.id !== e.pointerId) return;
    const dest = document
      .elementFromPoint(e.clientX, e.clientY)
      ?.closest("main .board button")?.ariaLabel;
    const { from, ghost } = drag;
    finish();
    if (ghost && dest && dest !== from && canStart(from)) drop(dest);
  });
  document.addEventListener("pointercancel", finish);
  window.addEventListener("blur", finish);
}
