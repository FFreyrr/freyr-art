'use strict';

// Crop coordinates in each full-screen export, shared by the inset and its guide.
const journeyDetails = {
  me: {title: '个人与设备', caption: '设备状态卡', crop: [40, 330, 700, 486]},
  'me-dark': {title: 'Me · 夜间主题', caption: '夜间主题设备状态卡', crop: [40, 330, 700, 486]},
  access: {title: '家庭数据权限', caption: '成员数据权限', crop: [22, 391, 541, 418]},
  following: {title: '关注请求与列表', caption: '收到的关注请求', crop: [22, 328, 541, 311]}
};
const journeyOptions = document.querySelector('.journey-options');
const journeyChoices = [...journeyOptions.querySelectorAll('[data-journey]')];
const journey = document.querySelector('.journey');
const profileReader = journey.querySelector('.profile-reader');
const profileScreen = journey.querySelector('#journey-img');
const profileInset = journey.querySelector('.journey-inset');
const sample = profileInset.querySelector('.journey-sample');
const insetImage = sample.querySelector('image');
const guide = journey.querySelector('.journey-guide');
const insetCaption = profileInset.querySelector('figcaption');
const reducedPageMotion = matchMedia('(prefers-reduced-motion: reduce)');
let requestedPage = 0;
let shownPage = 0;
let pageAnimations = [];

let guideFrame = 0;

function scheduleJourneyGuide() {
  if (!guideFrame) guideFrame = requestAnimationFrame(drawJourneyGuide);
}

function drawJourneyGuide() {
  guideFrame = 0;
  const [x, y, width, height] = journeyDetails[journeyChoices[shownPage].dataset.journey].crop;
  const page = profileScreen.getBoundingClientRect();
  const reader = profileReader.getBoundingClientRect();
  const scale = page.width / Number(profileScreen.getAttribute('width'));
  const top = page.top + y * scale;
  const bottom = top + height * scale;
  guide.toggleAttribute('hidden', journey.querySelector('.journey-outgoing') !== null ||
    bottom <= reader.top + 2 || top >= reader.bottom - 2);
  if (guide.hasAttribute('hidden')) return;

  const board = journey.getBoundingClientRect();
  const target = sample.getBoundingClientRect();
  const startX = page.left - board.left + (x + width - 6) * scale;
  const startY = Math.max(reader.top + 2, Math.min((top + bottom) / 2, reader.bottom - 2)) - board.top;
  const endY = (target.top + target.bottom) / 2 - board.top;
  const stacked = target.top >= reader.bottom;
  const endX = (stacked ? target.right + 2 : target.left - 2) - board.left;
  const bendX = stacked ? Math.max(reader.right - board.left, endX) + 10 :
    (reader.right - board.left + endX) / 2;
  guide.querySelector('path').setAttribute('d', 'M '+startX+' '+startY+' H '+bendX+' V '+endY+' H '+endX);
  const dot = guide.querySelector('circle');
  dot.setAttribute('cx', startX);
  dot.setAttribute('cy', startY);
}

profileReader.addEventListener('scroll', scheduleJourneyGuide, {passive: true});
const journeySizeObserver = new ResizeObserver(scheduleJourneyGuide);
for (const el of [journey, profileReader, sample]) journeySizeObserver.observe(el);

function selectJourneyPill(index) {
  journeyOptions.style.setProperty('--journey-index', index);
  journeyChoices.forEach((button, i) => {
    button.classList.toggle('selected', i === index);
    button.setAttribute('aria-pressed', String(i === index));
  });
}

function loadJourneyImage(asset) {
  const image = new Image();
  image.src = 'assets/' + asset + '.webp';
  return image.decode();
}

function captureJourneyPage() {
  const snapshot = document.createElement('div');
  snapshot.className = 'journey-outgoing';
  snapshot.setAttribute('aria-hidden', 'true');
  snapshot.style.height = profileReader.offsetHeight + 'px';
  const image = profileScreen.cloneNode(false);
  image.removeAttribute('id');
  image.loading = 'eager';
  image.style.transform = 'translateY(' + -profileReader.scrollTop + 'px)';
  snapshot.append(image);
  profileReader.after(snapshot);
  return snapshot;
}

function animateJourneyPage(outgoing, direction) {
  const timing = {duration: 370, easing: 'cubic-bezier(.22,.7,.2,1)'};
  const exit = outgoing.animate([
    {opacity: 1, transform: 'translateX(0)'},
    {opacity: 0, transform: 'translateX(' + -18 * direction + '%)'}
  ], timing);
  exit.onfinish = exit.oncancel = () => {
    outgoing.remove();
    scheduleJourneyGuide();
  };
  const enter = profileReader.animate([
    {opacity: .14, transform: 'translateX(' + 27 * direction + '%)'},
    {opacity: 1, transform: 'translateX(0)'}
  ], timing);
  const detail = profileInset.animate([
    {opacity: .25, transform: 'translateX(' + 12 * direction + 'px)'},
    {opacity: 1, transform: 'translateX(0)'}
  ], timing);
  pageAnimations = [enter, exit, detail];
}

async function showJourneyPage(index) {
  requestedPage = index;
  selectJourneyPill(index);
  if (index === shownPage) return;
  const key = journeyChoices[index].dataset.journey;
  const {crop, caption, title} = journeyDetails[key];
  try {
    await loadJourneyImage(key);
  } catch {
    if (index === requestedPage) selectJourneyPill(shownPage);
    return;
  }
  if (index !== requestedPage || index === shownPage) return;
  for (const animation of pageAnimations) animation.cancel();
  journey.querySelector('.journey-outgoing')?.remove();
  stopProfileScroll();
  const outgoing = reducedPageMotion.matches ? null : captureJourneyPage();
  const longScreen = key === 'me' || key === 'me-dark';
  profileReader.classList.toggle('is-scrollable', longScreen);
  profileReader.tabIndex = longScreen ? 0 : -1;
  profileReader.setAttribute('aria-label', title + (longScreen ? '，可上下滚动阅读' : ''));
  const exportWidth = longScreen ? 780 : 585;
  const exportHeight = longScreen ? 3020 : 1304;
  profileScreen.width = exportWidth;
  profileScreen.height = exportHeight;
  profileScreen.src = 'assets/' + key + '.webp';
  profileScreen.alt = title;
  profileReader.scrollTop = 0;
  sample.setAttribute('viewBox', crop.join(' '));
  insetImage.setAttribute('href', profileScreen.getAttribute('src'));
  insetImage.setAttribute('width', exportWidth);
  insetImage.setAttribute('height', exportHeight);
  journey.style.setProperty('--sample-ratio', crop[2] / exportWidth);
  journey.style.setProperty('--sample-top', crop[1] / exportWidth);
  insetCaption.textContent = caption;
  journey.dataset.journeyView = key;
  if (outgoing) animateJourneyPage(outgoing, Math.sign(index - shownPage));
  shownPage = index;
  drawJourneyGuide();
}

journeyChoices.forEach((button, i) => {
  button.addEventListener('click', () => showJourneyPage(i));
  button.addEventListener('keydown', event => {
    const count = journeyChoices.length;
    const index = {ArrowLeft: (i + count - 1) % count, ArrowRight: (i + 1) % count, Home: 0, End: count - 1}[event.key];
    if (index === undefined) return;
    event.preventDefault();
    journeyChoices[index].focus({preventScroll: true});
    showJourneyPage(index);
  });
});

const familyArt = document.querySelector('.family-art');
const familyScreen = document.querySelector('.family-frame');
const svgNs = 'http://www.w3.org/2000/svg';
const leaders = document.createElementNS(svgNs,'svg');
leaders.classList.add('family-leaders');
leaders.setAttribute('aria-hidden','true');
familyArt.append(leaders);
function addLeader(marks, route, x, y) {
  const path = document.createElementNS(svgNs,'path');
  path.setAttribute('d', route);
  const dot = document.createElementNS(svgNs,'circle');
  dot.setAttribute('cx', x);
  dot.setAttribute('cy', y);
  dot.setAttribute('r', '3');
  marks.push(path, dot);
}

function positionStateGuides(view, art, compact) {
  const page = familyScreen.querySelector('[data-view="' + view + '"]');
  const frame = familyScreen.getBoundingClientRect();
  // Use the page's resting geometry even while its flip transform is running.
  const left = frame.left - art.left + page.offsetLeft;
  const top = frame.top - art.top + page.offsetTop;
  const right = left + page.offsetWidth;
  const scale = page.offsetWidth / 390;
  const inset = compact ? 10 : 22;
  const gutter = compact ? 12 : 24;
  const group = familyArt.querySelector('[data-guides="' + view + '"]');
  const marks = [];
  for (const note of group.children) {
    const fromLeft = !compact && note.dataset.side === 'left';
    const [targetX, targetY, laneY] = note.dataset.target.split(' ').map(Number);
    const x = left + scale * targetX;
    const y = top + scale * targetY;
    const lane = top + scale * laneY;
    const edge = fromLeft ? left - gutter : right + gutter;
    const room = fromLeft ? edge - inset : art.width - inset - edge;
    const width = Math.min(200, room);
    note.style.width = width + 'px';
    note.style.left = (fromLeft ? edge - width : edge) + 'px';
    note.style.top = lane + 'px';
    note.dataset.align = fromLeft ? 'end' : 'start';
    const start = edge + (fromLeft ? 4 : -4);
    addLeader(marks, 'M '+start+' '+lane+' H '+x+' V '+y, x, y);
  }
  leaders.replaceChildren(...marks);
}

function positionLeaders() {
  const art = familyArt.getBoundingClientRect();
  const compact = window.innerWidth <= 740;
  leaders.setAttribute('viewBox','0 0 '+art.width+' '+art.height);
  if (familyArt.dataset.familyView !== 'family') {
    positionStateGuides(familyArt.dataset.familyView, art, compact);
    return;
  }
  if (compact) {leaders.replaceChildren();return;}
  const phone = familyScreen.getBoundingClientRect();
  const parts = [
    ['.f-one',true,0.145],['.f-two',false,0.25],
    ['.f-three',true,0.45],['.f-four',false,0.955]
  ];
  const marks=[];
  for (const [selector,left,fraction] of parts) {
    const note = familyArt.querySelector(selector);
    const anchor = (note.querySelector('figure') || note.querySelector('h3')).getBoundingClientRect();
    const x = (left?anchor.right+5:anchor.left-5)-art.left;
    const y = anchor.top + anchor.height/2 - art.top;
    const toX = (left?phone.left+8:phone.right-8)-art.left;
    const toY = phone.top + fraction*phone.height-art.top;
    const mid = x+(toX-x)*.55;
    addLeader(marks, 'M '+x+' '+y+' H '+mid+' V '+toY+' H '+toX, toX, toY);
  }
  leaders.replaceChildren(...marks);
}
const leaderObserver=new ResizeObserver(positionLeaders);
leaderObserver.observe(familyArt);
document.fonts.ready.then(positionLeaders);

const designMenu = document.querySelector('.design-menu');
document.addEventListener('click', event => {
  if (!designMenu.contains(event.target) || event.target.closest('.menu-links a')) designMenu.open = false;
});
designMenu.addEventListener('keydown', event => {
  if (event.key === 'Escape' && designMenu.open) {
    designMenu.open = false;
    designMenu.querySelector('summary').focus();
  }
});

const libraryLinks = [...document.querySelectorAll('.library-nav a')];
const libraryChapters = libraryLinks.map(link => document.getElementById(link.hash.slice(1)));
function markLibraryChapter() {
  const cut = document.querySelector('.library-nav').offsetHeight + window.innerHeight * 0.22;
  let current = libraryChapters[0];
  for (const chapter of libraryChapters) {
    if (chapter.getBoundingClientRect().top <= cut) current = chapter;
  }
  for (const link of libraryLinks) {
    if (link.hash === '#' + current.id) link.setAttribute('aria-current','location');
    else link.removeAttribute('aria-current');
  }
}
const chapterObserver = new IntersectionObserver(markLibraryChapter, {
  rootMargin:'-22% 0px -65% 0px'
});
libraryChapters.forEach(chapter => chapterObserver.observe(chapter));
window.addEventListener('hashchange',markLibraryChapter);
markLibraryChapter();

const reportReader = document.querySelector('.report-reader');
const reportHover = matchMedia('(any-hover: hover) and (prefers-reduced-motion: no-preference)');
function attachScrollReader(reader) {
  let speed = 0;
  let frame = 0;
  let offset = 0;
  let lastTime = 0;
  let pointer = null;

  function stop() {
    cancelAnimationFrame(frame);
    frame = 0;
    speed = 0;
    pointer = null;
  }

  function advance(time) {
    const limit = reader.scrollHeight - reader.clientHeight;
    const elapsed = Math.max(0, Math.min(50, time - lastTime));
    lastTime = time;
    offset = Math.max(0, Math.min(limit, offset + speed * elapsed / 1000));
    reader.scrollTop = offset;
    if ((speed < 0 && offset === 0) || (speed > 0 && offset === limit)) stop();
    else frame = requestAnimationFrame(advance);
  }

  function steer(event) {
    if (!reportHover.matches || event.pointerType !== 'mouse' || event.buttons ||
        reader.closest('[inert]') || reader.scrollHeight <= reader.clientHeight) return stop();
    pointer = {x: event.clientX, y: event.clientY};
    updateSpeed();
  }

  function updateSpeed() {
    if (!pointer) return;
    // Measure the visible part so both directions are reachable on short displays.
    const bounds = reader.getBoundingClientRect();
    const top = Math.max(0, bounds.top);
    const height = Math.min(innerHeight, bounds.bottom) - top;
    if (height <= 0 || pointer.x < bounds.left || pointer.x > bounds.right ||
        pointer.y < top || pointer.y > top + height) return stop();
    const position = (pointer.y - top) / height;
    const distance = Math.max(0, Math.abs(position - .5) - .15);
    if (!distance) return stop();
    speed = Math.sign(position - .5) * (40 + 740 * distance);
    if (!frame) {
      lastTime = performance.now();
      offset = reader.scrollTop;
      frame = requestAnimationFrame(advance);
    }
  }

  reader.addEventListener('pointerenter', steer);
  reader.addEventListener('pointermove', steer);
  for (const event of ['pointerleave','pointercancel','pointerdown','wheel','keydown']) {
    reader.addEventListener(event, stop, {passive:true});
  }
  window.addEventListener('scroll', updateSpeed, {passive:true});
  window.addEventListener('blur', stop);
  window.addEventListener('resize', stop);
  reportHover.addEventListener('change', stop);
  return stop;
}
const stopReportScroll = attachScrollReader(reportReader);
const stopProfileScroll = attachScrollReader(profileReader);
const dayArtwork = document.querySelector('.daily-screens [data-chapter-layer="day"] img');
const profileHeightObserver = new ResizeObserver(([entry]) => {
  journey.style.setProperty('--day-screen-limit', entry.contentRect.height + 'px');
});
profileHeightObserver.observe(dayArtwork);

const statusDial = document.querySelector('.status-dial');
const dialLayer = statusDial.closest('[data-chapter-layer]');
let dialInView = false;
function updateDialMotion() {
  if (dialLayer.inert) statusDial.dataset.motion = 'ready';
  else if (dialInView && statusDial.dataset.motion === 'ready') statusDial.dataset.motion = 'playing';
}
statusDial.dataset.motion = 'ready';
const dialObserver = new IntersectionObserver(([entry]) => {
  dialInView = entry.intersectionRatio >= .35;
  updateDialMotion();
}, {threshold: .35});
dialObserver.observe(statusDial);

for (const switcher of document.querySelectorAll('.chapter-switch')) {
  const choices = [...switcher.querySelectorAll('[role="tab"]')];
  const familyStage = switcher.closest('#family')?.querySelector('.family-art');
  const flipStage = switcher.closest('section').querySelector('[data-flip-stage]');
  function activate(choice) {
    for (const tab of choices) {
      const active = tab === choice;
      tab.setAttribute('aria-selected', String(active));
      tab.tabIndex = active ? 0 : -1;
      if (!familyStage && !flipStage) document.getElementById(tab.getAttribute('aria-controls')).hidden = !active;
    }
    if (flipStage) {
      flipStage.setAttribute('aria-labelledby', choice.id);
      for (const layer of flipStage.querySelectorAll('[data-chapter-layer]')) {
        layer.inert = layer.dataset.chapterLayer !== choice.dataset.chapterView;
        layer.setAttribute('aria-hidden', String(layer.inert));
      }
      if (flipStage.contains(statusDial)) {
        updateDialMotion();
        if (reportReader.closest('[inert]')) stopReportScroll();
      }
      return;
    }
    if (familyStage) {
      const view = choice.dataset.chapterView;
      familyStage.dataset.familyView = view;
      familyStage.setAttribute('aria-labelledby', choice.id);
      for (const page of familyStage.querySelectorAll('.family-page')) {
        page.inert = page.dataset.view !== view;
        page.setAttribute('aria-hidden', String(page.inert));
      }
      for (const group of familyStage.querySelectorAll('.family-guides')) {
        group.hidden = group.dataset.guides !== view;
      }
      positionLeaders();
      return;
    }
  }
  choices.forEach((tab, index) => {
    tab.addEventListener('click', () => activate(tab));
    tab.addEventListener('keydown', event => {
      const length = choices.length;
      const position = {ArrowRight: (index + 1) % length, ArrowLeft: (index + length - 1) % length, Home: 0, End: length - 1}[event.key];
      if (position === undefined) return;
      event.preventDefault();
      choices[position].focus({preventScroll: true});
      activate(choices[position]);
    });
  });
}
