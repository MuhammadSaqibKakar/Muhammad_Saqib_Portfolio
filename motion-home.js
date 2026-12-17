// Local, dependency-free motion enhancements. No external animation libraries.
(() => {
  'use strict';
  const q = (s, root = document) => root.querySelector(s);
  const all = (s, root = document) => Array.from(root.querySelectorAll(s));
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  const wide = matchMedia('(min-width: 981px)');
  const fine = matchMedia('(hover: hover) and (pointer: fine)');
  const root = document.documentElement;
  const gallery = q('#motion-gallery');
  const prev = q('.motion-gallery-prev');
  const next = q('.motion-gallery-next');
  const count = q('.motion-gallery-count');
  const bar = q('.motion-gallery-progress i');
  const projects = gallery ? all(':scope > .selected-project', gallery) : [];
  const progress = q('.motion-progress span');
  const marquee = q('.motion-marquee');
  const pause = q('.motion-marquee-toggle');
  const identity = q('.motion-id');
  const footer = q('.motion-footer-signature');
  let frame = 0;
  let selected = 0;
  let motion = false;

  function setMotion() {
    motion = !reduced.matches;
    root.classList.toggle('motion-ready', motion);
    if (!motion && identity) {
      identity.style.removeProperty('--id-rx');
      identity.style.removeProperty('--id-ry');
    }
    if (footer && !motion) footer.classList.add('is-visible');
    if (gallery) {
      if (motion && wide.matches) gallery.setAttribute('tabindex','0');
      else gallery.removeAttribute('tabindex');
    }
    requestUpdate();
  }
  function offsetOf(el) {
    return el.getBoundingClientRect().left - gallery.getBoundingClientRect().left + gallery.scrollLeft;
  }
  function updateGallery() {
    if (!gallery || !projects.length || !motion || !wide.matches) return;
    const max = Math.max(0, gallery.scrollWidth - gallery.clientWidth);
    const left = gallery.scrollLeft;
    let nearest = 0;
    let delta = Infinity;
    projects.forEach((el,i) => {
      const d = Math.abs(left - Math.min(max,offsetOf(el)));
      if (d < delta) { delta = d; nearest = i; }
    });
    if (max > 2 && left >= max - 3) nearest = projects.length - 1;
    selected = nearest;
    if (prev) prev.disabled = left <= 3;
    if (next) next.disabled = left >= max - 3;
    if (count) count.textContent = String(selected + 1).padStart(2,'0') + ' / ' + String(projects.length).padStart(2,'0');
    if (bar) bar.style.width = (100 * (selected + 1) / projects.length) + '%';
  }
  function go(i) {
    if (!gallery || !motion || !wide.matches || !projects.length) return;
    i = Math.max(0, Math.min(projects.length-1,i));
    const max = gallery.scrollWidth - gallery.clientWidth;
    const left = i === projects.length - 1 ? max : Math.min(max,offsetOf(projects[i]));
    gallery.scrollTo({left,behavior:'smooth'});
  }
  function update() {
    frame = 0;
    if (progress && motion) {
      const max = Math.max(1,root.scrollHeight - innerHeight);
      progress.style.transform = 'scaleX(' + Math.max(0,Math.min(1,scrollY/max)) + ')';
    }
    updateGallery();
  }
  function requestUpdate() { if (!frame) frame = requestAnimationFrame(update); }
  all('.hero-social-rail .rail-link').forEach((el,i) => el.style.setProperty('--motion-order',String(i)));
  if (prev) prev.addEventListener('click',() => go(selected-1));
  if (next) next.addEventListener('click',() => go(selected+1));
  if (gallery) {
    gallery.addEventListener('scroll',requestUpdate,{passive:true});
    gallery.addEventListener('keydown',e => {
      if (e.target !== gallery || !motion || !wide.matches) return;
      if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') { e.preventDefault(); go(selected + (e.key === 'ArrowRight' ? 1 : -1)); }
      if (e.key === 'Home' || e.key === 'End') { e.preventDefault(); go(e.key === 'Home' ? 0 : projects.length-1); }
    });
  }
  if (pause && marquee) {
    pause.addEventListener('click',() => {
      const paused = marquee.classList.toggle('is-paused');
      pause.setAttribute('aria-pressed',String(paused));
      pause.setAttribute('aria-label',paused ? 'Resume moving text' : 'Pause moving text');
      const symbol = q('span',pause);
      if (symbol) symbol.textContent = paused ? '▶' : 'Ⅱ';
    });
  }
  if (identity) {
    function resetTilt() {
      identity.classList.remove('is-tilting');
      identity.style.setProperty('--id-rx','0deg');
      identity.style.setProperty('--id-ry','0deg');
    }
    identity.addEventListener('pointermove',e => {
      if (!motion || !fine.matches || e.pointerType === 'touch') return;
      const rect = identity.getBoundingClientRect();
      const x = Math.max(-1,Math.min(1,2*(e.clientX-rect.left)/rect.width-1));
      const y = Math.max(-1,Math.min(1,2*(e.clientY-rect.top)/rect.height-1));
      identity.classList.add('is-tilting');
      identity.style.setProperty('--id-rx',(-y*13).toFixed(2)+'deg');
      identity.style.setProperty('--id-ry',(x*17).toFixed(2)+'deg');
    });
    identity.addEventListener('pointerleave',resetTilt);
    identity.addEventListener('blur',resetTilt);
    identity.addEventListener('click',() => {
      resetTilt();
      const flipped = identity.classList.toggle('is-flipped');
      identity.setAttribute('aria-pressed',String(flipped));
      identity.setAttribute('aria-label',flipped ? 'Show portrait side of Saqib Kakar’s professional identity card' : 'Show credentials side of Saqib Kakar’s professional identity card');
    });
  }
  if (footer) {
    if ('IntersectionObserver' in window) {
      const observer = new IntersectionObserver(entries => {
        if (entries.some(e => e.isIntersecting)) { footer.classList.add('is-visible'); observer.disconnect(); }
      },{threshold:.15});
      observer.observe(footer);
    } else footer.classList.add('is-visible');
  }
  window.addEventListener('scroll',requestUpdate,{passive:true});
  window.addEventListener('resize',requestUpdate,{passive:true});
  const watch = (m,fn) => { if (m.addEventListener) m.addEventListener('change',fn); else if (m.addListener) m.addListener(fn); };
  watch(reduced,setMotion);
  watch(wide,setMotion);
  setMotion();
  // Update after font metrics settle, without blocking the first paint.
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(requestUpdate);
})();