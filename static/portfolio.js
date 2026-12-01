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
const frames = Array.from(document.querySelectorAll(".film, .artwork, .project-art"));
let pendingFrame = 0;
function updateEntryScales() {
  pendingFrame = 0;
  if (motionPreference.matches) return;
  const height = window.innerHeight;
  const progress = frames.map(frame => {
    const bounds = frame.getBoundingClientRect();
    const distance = Math.min(height, bounds.height) * .93;
    return Math.min(1, Math.max(0, (height - bounds.top) / distance));
  });
  frames.forEach((frame, index) => {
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
