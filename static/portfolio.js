const clock = document.querySelector(".clock");
const timeFormat = new Intl.DateTimeFormat("en-GB", {
  hour: "2-digit", minute: "2-digit", second: "2-digit", hourCycle: "h23"
});
function updateClock() {
  const now = new Date();
  clock.textContent = timeFormat.format(now);
  clock.dateTime = now.toISOString();
}
updateClock();
setInterval(updateClock, 1000);

const motionPreference = matchMedia("(prefers-reduced-motion: reduce)");
const frames = Array.from(document.querySelectorAll(".film, .artwork, .project-art"))
  .filter(frame => !frame.closest(".project-pair"));
const nearby = new Set(frames);
if ("IntersectionObserver" in window) {
  const observer = new IntersectionObserver(entries => {
    for (const { target, isIntersecting } of entries) {
      if (isIntersecting) nearby.add(target);
      else nearby.delete(target);
    }
    scheduleEntryScales();
  }, { rootMargin: "160px 0px" });
  frames.forEach(frame => observer.observe(frame));
}
let pendingFrame = 0;
function updateEntryScales() {
  pendingFrame = 0;
  if (motionPreference.matches) return;
  const height = window.innerHeight;
  const visible = Array.from(nearby);
  const progress = visible.map(frame => {
    const bounds = frame.getBoundingClientRect();
    const distance = Math.min(height, bounds.height) * .93;
    return Math.min(1, Math.max(0, (height - bounds.top) / distance));
  });
  visible.forEach((frame, index) => {
    frame.style.setProperty("--entry-scale", .875 + .125 * progress[index]);
  });
}
function scheduleEntryScales() {
  if (!pendingFrame) pendingFrame = requestAnimationFrame(updateEntryScales);
}
window.addEventListener("scroll", scheduleEntryScales, { passive: true });
window.addEventListener("resize", scheduleEntryScales);
motionPreference.addEventListener("change", scheduleEntryScales);
document.fonts.ready.then(scheduleEntryScales);
updateEntryScales();
