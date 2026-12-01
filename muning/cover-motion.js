'use strict';

(() => {
  const cover = document.querySelector('.cover');
  const stage = cover.querySelector('.cover-spread');
  const backgrounds = cover.querySelector('.cover-backgrounds');
  const nav = cover.querySelector('.cover-app-nav');
  const header = document.querySelector('.sitebar');
  const tabs = [...nav.querySelectorAll('[data-cover-tab]')];
  // Step zero is the untouched cover. Steps 1–3 play Family, Alerts and Me.
  const last = tabs.length;
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const demo = stage.querySelector('.cover-demo');
  const home = demo.querySelector('.demo-home');
  const route = demo.querySelector('.demo-route');
  const detail = demo.querySelector('.demo-destination');
  const pinned = demo.querySelector('.demo-pinned-header');
  const tap = demo.querySelector('.demo-tap');
  const hand = stage.querySelector('.cover-art');
  const coverImage = stage.querySelector('.cover-image');
  const member = route.querySelector('.demo-member');
  const reader = member.querySelector('.member-reader');
  const day = member.querySelector('.member-day');
  const report = member.querySelector('.member-report');
  const viewButtons = [...member.querySelectorAll('[data-member-view]')];
  const dial = document.querySelector('#daily .status-dial').cloneNode(true);
  dial.querySelector('mask').id = 'cover-ring-reveal';
  dial.querySelector('[mask]').setAttribute('mask', 'url(#cover-ring-reveal)');
  day.append(dial);
  let memberTimers = [];
  let scrollFrame = 0;
  const sequences = [
    {home: 'family', detail: 'day', tapX: 31, tapY: 79, alt: '从家庭首页打开Mom，浏览24小时状态环和当天指标，再切换至Report'},
    {home: 'alerts', detail: 'event', tapX: 85, tapY: 54, alt: '打开久坐提醒，向下查看家庭留言'},
    {home: 'me-dark', tapX: 82.5, tapY: 119.5, alt: '在夜间个人页中向下滑动，轻点Try vibration试振'}
  ];
  let generation = 0;
  let animations = [];
  const manual = matchMedia('(prefers-reduced-motion: reduce), (max-height: 560px)');
  const nativeLift = CSS.supports('animation-timeline: view()') &&
    CSS.supports('animation-range: contain 0% contain 30%');
  let selected = 0;
  let start = 0;
  let travel = 1;
  let exitDistance = 1;
  let lastFade = -1;
  const familyChapter = document.querySelector('.family-chapters');
  const visibleSections = new Set();
  function syncNavTheme() {
    const darkCover = visibleSections.has(cover) && stage.dataset.scene === 'me';
    header.classList.toggle('on-family', darkCover || visibleSections.has(familyChapter));
  }
  let destination = null;
  let wheelDirection = 0;
  let lastWheelTime = -Infinity;
  let lastWheelAmount = 0;

  function play(element, frames, duration, delay = 0, fill = 'both') {
    animations.push(element.animate(frames, {duration, delay, fill, easing: 'cubic-bezier(.22,.72,.24,1)'}));
  }

  function stopMemberPlayback() {
    for (const timer of memberTimers) clearTimeout(timer);
    memberTimers = [];
    cancelAnimationFrame(scrollFrame);
  }

  function later(delay, action) {
    memberTimers.push(setTimeout(action, delay));
  }

  function setMemberView(view) {
    member.dataset.viewMode = view;
    day.hidden = view !== 'day';
    report.hidden = view !== 'report';
    for (const button of viewButtons) {
      button.setAttribute('aria-pressed', String(button.dataset.memberView === view));
    }
    reader.scrollTop = 0;
    dial.dataset.motion = 'ready';
    if (view === 'day' && !member.inert) {
      // Resolve the empty ring before restarting the same sweep used in Day View.
      getComputedStyle(dial.querySelector('.dial-sweep')).strokeDashoffset;
      dial.dataset.motion = 'playing';
    }
  }

  function scrollMemberTo(pageWidths, duration) {
    const from = reader.scrollTop;
    const to = Math.min(reader.clientWidth * pageWidths, reader.scrollHeight - reader.clientHeight);
    const startTime = performance.now();
    function advance(time) {
      const t = Math.min(1, (time - startTime) / duration);
      reader.scrollTop = from + (to - from) * t * t * (3 - 2 * t);
      if (t < 1) scrollFrame = requestAnimationFrame(advance);
    }
    cancelAnimationFrame(scrollFrame);
    scrollFrame = requestAnimationFrame(advance);
  }

  function runMemberDemo() {
    member.inert = false;
    setMemberView('day');
    if (reduced.matches) return;
    // Let the ring resolve, pan to the measurements, then use the pinned switch.
    later(1750, () => scrollMemberTo(.84, 1150));
    later(3710, () => play(viewButtons[1], [
      {backgroundColor: 'transparent'}, {backgroundColor: 'rgb(107 83 62 / 18%)'}, {backgroundColor: 'transparent'}
    ], 420, 0, 'none'));
    later(4030, () => setMemberView('report'));
    later(5360, () => scrollMemberTo(.82, 1050));
  }

  for (const button of viewButtons) {
    button.addEventListener('click', () => {
      stopMemberPlayback();
      setMemberView(button.dataset.memberView);
    });
  }
  for (const type of ['pointerdown', 'wheel', 'keydown', 'touchstart', 'focusin']) {
    reader.addEventListener(type, stopMemberPlayback, {passive: true});
  }
  function canScrollMember(direction) {
    return direction > 0 ? reader.scrollTop < reader.scrollHeight - reader.clientHeight - 1 : reader.scrollTop > 1;
  }

  async function select(step, replay = false) {
    if (stage.dataset.scene && step === selected && !replay) return;
    selected = step;
    const index = Math.max(0, step - 1);
    const sequence = sequences[index];
    const current = ++generation;
    tabs.forEach((tab, i) => tab.setAttribute('aria-pressed', String(i === index)));
    stage.dataset.scene = tabs[index].dataset.coverTab;
    const scene = stage.dataset.scene;
    const sceneImages = stage.querySelectorAll('.cover-deck-' + scene + ' img[data-src], .cover-screen-' + scene + '[data-src]');
    for (const image of sceneImages) {
      image.src = image.dataset.src;
      image.removeAttribute('data-src');
    }
    syncNavTheme();
    stopMemberPlayback();
    member.inert = true;
    member.hidden = sequence.detail !== 'day';
    demo.hidden = true;
    for (const animation of animations) animation.cancel();
    animations = [];
    coverImage.alt = step ? sequence.alt : '手持手机展示Muning家庭首页';
    if (!step) return;

    home.style.transform = '';
    home.src = 'assets/' + sequence.home + '.webp' + (sequence.home === 'family' ? '?v=2' : '');
    route.hidden = !sequence.detail;
    detail.hidden = pinned.hidden = !member.hidden;
    if (!member.hidden) setMemberView('day');
    if (sequence.detail) {
      detail.src = 'assets/' + sequence.detail + '.webp';
      pinned.style.backgroundImage = 'url("' + detail.src + '")';
    }
    try {
      await Promise.all((sequence.detail ? [home, detail] : [home]).map(image => image.decode()));
    } catch { return; }
    if (current !== generation) return;
    demo.hidden = false;
    tap.style.left = sequence.tapX + '%';
    tap.style.top = sequence.tapY + 'cqw';
    if (reduced.matches) {
      if (!sequence.detail) home.style.transform = 'translateY(-93cqw)';
      if (!member.hidden) runMemberDemo();
      return;
    }
    play(demo, [{opacity: 0}, {opacity: 1}], 200);
    const tapTime = sequence.detail ? 720 : 1600;
    play(tap, [
      {opacity: 0, transform: 'scale(.52)'},
      {opacity: .92, transform: 'scale(.85)', offset: .32},
      {opacity: 0, transform: 'scale(1.55)'}
    ], 470, tapTime, 'none');
    if (sequence.detail) {
      play(route, [{opacity: 0, transform: 'translateX(20%)'}, {opacity: 1, transform: 'translateX(0)'}], 380, tapTime + 230);
      if (!member.hidden) later(tapTime + 610, runMemberDemo);
      if (sequence.detail === 'event') {
        play(detail, [{transform: 'translateY(0)'}, {transform: 'translateY(-51cqw)'}], 800, 1940);
      }
    } else {
      play(home, [{transform: 'translateY(0)'}, {transform: 'translateY(-93cqw)'}], 760, 560);
      play(hand, [0,-1.6,1.6,-1.2,1.2,-.6,0].map(x => ({translate: x + 'px 0'})), 220, tapTime + 180, 'none');
    }
  }

  function followDocument() {
    const y = window.scrollY;
    // Keep the header footprint steady and allow a small dead band near the top.
    if (y >= 48) header.classList.add('is-island');
    else if (y <= 8) header.classList.remove('is-island');
    const exit = Math.max(0, Math.min(1, (y - start - travel) / exitDistance));
    if (exit !== lastFade) {
      backgrounds.style.setProperty('--cover-exit-opacity', 1 - exit * exit * (3 - 2 * exit));
      lastFade = exit;
    }
    if (manual.matches) {
      if (y < 2 && selected && !nav.contains(document.activeElement)) select(0);
      else if (!selected && y > 14 && y < start + stage.offsetHeight) select(1);
      return;
    }
    if (destination !== null) {
      if (Math.abs(y - destination) > 1) return;
      destination = null;
    }
    const position = Math.max(0, Math.min(last, (y - start) / travel * last));
    // A small dead band lets a touchpad reverse at a boundary without flickering.
    if (y <= 2) select(0);
    else if (!selected && y > 14 && position < 1) select(1);
    else if (position >= 1 || selected > 1) {
      if (Math.abs(position - selected) > .55) select(Math.max(1, Math.round(position)));
    }
    if (!nativeLift && (position > 0.12 || position < 0.06)) {
      stage.classList.toggle('is-raised', position > 0.12);
    }
  }

  function measure() {
    start = cover.getBoundingClientRect().top + window.scrollY;
    const stageHeight = stage.offsetHeight;
    exitDistance = Math.max(1, stageHeight * 0.42);
    travel = manual.matches ? 1 : Math.max(1, cover.offsetHeight - stageHeight - exitDistance);
    destination = null;
    followDocument();
  }

  function updateMode() {
    cover.classList.toggle('is-scrollable', !manual.matches);
    stage.classList.remove('is-raised');
    select(selected, true);
    measure();
  }

  function releaseDestination() {
    destination = null;
  }

  function goToStep(index, replay = false) {
    select(index, replay);
    if (manual.matches) return;
    destination = index === 0 ? 0 : Math.round(start + travel * index / last);
    window.scrollTo({top: destination, behavior: 'smooth'});
  }

  function pageWithWheel(event) {
    if (manual.matches || event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey || event.shiftKey ||
        !event.deltaY || Math.abs(event.deltaX) >= Math.abs(event.deltaY) ||
        window.scrollY > start + travel + 1 || document.body.classList.contains('modal-open')) return;

    const direction = Math.sign(event.deltaY);
    if (reader.contains(event.target) && canScrollMember(direction)) return;
    const amount = Math.abs(event.deltaY);
    const elapsed = event.timeStamp - lastWheelTime;
    // One trackpad flick can emit a long stream of decaying wheel events.
    // Also recognize separately spaced, equal-size mechanical wheel notches.
    const detent = event.deltaMode !== WheelEvent.DOM_DELTA_PIXEL || amount === 100 || amount === 120;
    const repeatNotch = detent && amount === lastWheelAmount && elapsed >= 75;
    lastWheelTime = event.timeStamp;
    lastWheelAmount = amount;
    if (direction === wheelDirection && elapsed < 150 && !repeatNotch) {
      event.preventDefault();
      return;
    }

    const next = selected + direction;
    if (next < 0 || next > last) {
      // A fresh outward gesture continues into the article (or back to the top).
      if (destination !== null) window.scrollTo({top: destination, behavior: 'instant'});
      releaseDestination();
      wheelDirection = 0;
      return;
    }
    event.preventDefault();
    wheelDirection = direction;
    goToStep(next);
  }

  tabs.forEach((button, index) => button.addEventListener('click', () => goToStep(index + 1, true)));

  let swipe = null;
  cover.addEventListener('touchstart', event => {
    const touch = event.touches[0];
    swipe = !manual.matches && event.touches.length === 1 && window.scrollY <= start + travel + 1
      ? {x: touch.clientX, y: touch.clientY, advanced: false} : null;
  }, {passive: true});
  cover.addEventListener('touchmove', event => {
    if (!swipe || event.touches.length !== 1) return;
    if (swipe.advanced) { if (event.cancelable) event.preventDefault(); return; }
    const touch = event.touches[0];
    const dy = swipe.y - touch.clientY;
    if (Math.abs(dy) < 8 || Math.abs(dy) <= Math.abs(swipe.x - touch.clientX)) return;
    if (reader.contains(event.target) && canScrollMember(Math.sign(dy))) { swipe = null; return; }
    const next = selected + Math.sign(dy);
    if (next < 0 || next > last || !event.cancelable) { swipe = null; return; }
    event.preventDefault();
    swipe.advanced = true;
    goToStep(next);
  }, {passive: false});
  for (const type of ['touchend', 'touchcancel']) {
    cover.addEventListener(type, () => { swipe = null; }, {passive: true});
  }
  for (const surface of [cover, header]) {
    surface.addEventListener('wheel', pageWithWheel, {passive: false});
  }
  // Touch, keyboard and scrollbar navigation still track the document.
  window.addEventListener('scroll', followDocument, {passive: true});
  for (const event of ['touchstart', 'pointerdown']) {
    window.addEventListener(event, releaseDestination, {passive: true});
  }
  window.addEventListener('keydown', releaseDestination);
  window.addEventListener('pageshow', measure);
  manual.addEventListener('change', updateMode);
  nav.hidden = false;
  updateMode();
  // Tint the floating site navigation while the cover or Family chapter is in view.
  const navTheme = new IntersectionObserver(entries => {
    for (const entry of entries) {
      if (entry.isIntersecting) visibleSections.add(entry.target);
      else visibleSections.delete(entry.target);
    }
    syncNavTheme();
  }, {rootMargin: '-50px 0px 0px 0px'});
  navTheme.observe(cover);
  navTheme.observe(familyChapter);

  const sizing = new ResizeObserver(measure);
  sizing.observe(cover);
  sizing.observe(stage);
  sizing.observe(header);
})();
