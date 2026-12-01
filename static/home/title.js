const title = document.querySelector(".cover-title");
for (const word of title.querySelectorAll(".word")) {
  const letters = Array.from(word.textContent, character => {
    const span = document.createElement("span");
    span.className = "letter";
    span.textContent = character;
    return span;
  });
  word.replaceChildren(...letters);
}

const letters = Array.from(title.querySelectorAll(".letter"));
const reducedTitleMotion = matchMedia("(prefers-reduced-motion: reduce)");
let centers = [];
let pointer = null;
let animation = 0;

function clearTitle() {
  pointer = null;
  cancelAnimationFrame(animation);
  animation = 0;
  for (const letter of letters) letter.removeAttribute("style");
}

function animateTitle(time) {
  animation = 0;
  if (!pointer || reducedTitleMotion.matches) return;
  const phase = time * .0055;
  letters.forEach((letter, index) => {
    const dx = pointer.x - centers[index].x;
    const dy = pointer.y - centers[index].y;
    const force = Math.max(0, 1 - Math.hypot(dx, dy) / 220);
    const x = (-dx * .075 + Math.sin(phase + index * .48) * 4.5) * force;
    const y = (-dy * .075 - 13 + Math.cos(phase + index * .42) * 5.5) * force;
    letter.style.transform = `translate(${x}px, ${y}px) rotate(${dx * .04 * force}deg) scale(${1 + .055 * force})`;
    letter.style.opacity = .9 + .16 * force;
    letter.style.textShadow = force ? `0 0 ${68 * force}px #ffffff94, 0 0 ${120 * force}px #ffffff38, 0 10px 26px #ffffff29` : "none";
  });
  animation = requestAnimationFrame(animateTitle);
}

title.addEventListener("pointermove", event => {
  if (event.pointerType === "touch" || reducedTitleMotion.matches) return;
  if (!pointer) centers = letters.map(letter => {
    const bounds = letter.getBoundingClientRect();
    return { x: bounds.left + bounds.width / 2, y: bounds.top + bounds.height / 2 };
  });
  pointer = { x: event.clientX, y: event.clientY };
  if (!animation) animation = requestAnimationFrame(animateTitle);
});
title.addEventListener("pointerleave", clearTitle);
window.addEventListener("resize", clearTitle);
window.addEventListener("scroll", () => { if (pointer) clearTitle(); }, { passive: true });
reducedTitleMotion.addEventListener("change", clearTitle);
