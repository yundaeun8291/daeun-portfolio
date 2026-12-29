(() => {
  const filterButtons = [...document.querySelectorAll('[data-filter]')];
  const cards = [...document.querySelectorAll('#project-list [data-types]')];
  let currentFilter = 'all';
  function filterProjects(value) {
    currentFilter = value;
    filterButtons.forEach(button => button.setAttribute('aria-pressed', String(button.dataset.filter === value)));
    cards.forEach(card => {
      const storyboard = card.dataset.variant === 'storyboard';
      card.hidden = value === 'storyboard'
        ? !storyboard
        : value !== 'all' && (storyboard || !card.dataset.types.split(' ').includes(value));
    });
  }
  filterButtons.forEach(button => button.addEventListener('click', () => filterProjects(button.dataset.filter)));
  try {
    const state = JSON.parse(sessionStorage.getItem('portfolio-list-state') || 'null');
    if (state && filterButtons.length && new URLSearchParams(location.search).has('return')) {
      const filter = filterButtons.find(button => button.dataset.filter === state.filter);
      filterProjects(filter?.dataset.filter || 'all');
      requestAnimationFrame(() => requestAnimationFrame(() => window.scrollTo({top:state.scroll || 0,behavior:'instant'})));
    }
  } catch (_) {}
  document.querySelectorAll('a[data-project]').forEach(link => link.addEventListener('click', () => {
    try { sessionStorage.setItem('portfolio-list-state', JSON.stringify({filter:currentFilter,scroll:window.scrollY})); } catch (_) {}
  }));
  document.querySelectorAll('[data-return]').forEach(link => {
    try {
      if (sessionStorage.getItem('portfolio-list-state')) {
        const destination = new URL(link.href);
        destination.searchParams.set('return', '1');
        link.href = destination.href;
      }
    } catch (_) {}
  });
  const reduceMotion = window.matchMedia('(prefers-reduced-motion: reduce)');
  const navLinks = [...document.querySelectorAll('.nav-links a')];
  if (navLinks.length && 'IntersectionObserver' in window) {
    const groups={home:'home',study:'study',guide:'resume',resume:'resume',projects:'projects','all-projects':'projects',about:'about',working:'about',career:'career',skills:'skills',tools:'skills',contact:'contact'};

    // 탱탱볼: 선택된 메뉴 아래에서 공이 튀어 다음 메뉴로 이동합니다.
    const navBar = navLinks[0].parentElement;
    const navBall = document.createElement('span');
    navBall.className = 'nav-ball';
    navBall.setAttribute('aria-hidden', 'true');
    navBall.innerHTML = '<i></i>';
    navBar.appendChild(navBall);
    let ballLink = null, navLock = false, lockTimer = 0, lastActive = null;

    function setBallLeft(link, animate) {
      const x = link.offsetLeft + link.offsetWidth / 2;
      if (!animate) navBall.style.transition = 'none';
      navBall.style.left = x + 'px';
      if (!animate) { void navBall.offsetWidth; navBall.style.transition = ''; }
    }
    function moveBall(link) {
      if (!link || link === ballLink) return;
      const first = !ballLink;
      ballLink = link;
      const still = reduceMotion.matches;
      setBallLeft(link, !first && !still);
      navBall.classList.add('on');
      if (still) return;
      navBall.classList.remove('hop', 'drop');
      void navBall.offsetWidth;
      navBall.classList.add(first ? 'drop' : 'hop');
    }
    function setActive(link) {
      navLinks.forEach(item => { if (item === link) item.setAttribute('aria-current','location'); else item.removeAttribute('aria-current'); });
      moveBall(link);
    }
    function unlock() {
      if (!navLock) return;
      navLock = false; clearTimeout(lockTimer);
      if (lastActive) setActive(lastActive);
    }

    const observer = new IntersectionObserver(entries => {
      const visible = entries.filter(entry => entry.isIntersecting).sort((a,b) => a.boundingClientRect.top - b.boundingClientRect.top);
      if (!visible.length) return;
      const active=groups[visible[0].target.id];
      lastActive = navLinks.find(link => link.hash === '#' + active) || null;
      if (!navLock && lastActive) setActive(lastActive);
    }, {rootMargin:'-15% 0px -60% 0px',threshold:0});
    Object.keys(groups).forEach(id => { const section=document.getElementById(id); if(section) observer.observe(section); });

    // 메뉴를 누르면 공이 목적지로 바로 튀고, 스크롤이 끝날 때까지 중간 구간은 건너뜁니다.
    navLinks.forEach(link => link.addEventListener('click', () => {
      navLock = true; clearTimeout(lockTimer);
      setActive(link);
      lockTimer = setTimeout(unlock, 1400);
    }));
    window.addEventListener('scrollend', () => { if (navLock) { clearTimeout(lockTimer); lockTimer = setTimeout(unlock, 80); } });
    window.addEventListener('resize', () => { if (ballLink) setBallLeft(ballLink, false); });
  }

  // 생각의 궤적: 스크롤에 맞춰 공이 01 → 02 → 03으로 튀어 갑니다.
  const bouncePath = document.querySelector('.bounce-path');
  if (bouncePath) {
    const rows = [...document.querySelectorAll('#about .story-row')];
    const marks = [...bouncePath.querySelectorAll('.bp-mark')];
    const svg = bouncePath.querySelector('svg');
    const trail = svg.querySelector('.bp-trail');
    const floor = svg.querySelector('.bp-floor');
    const ticks = [...svg.querySelectorAll('.bp-tick')];
    const ball = bouncePath.querySelector('.bp-ball');
    const STOPS = [0, .165, .5, .835];
    const HEIGHTS = [0, 64, 92, 64];
    const START_H = 80, F = 112, R = 8;
    let W = 0, pos = 1, goal = 1, busy = false;

    const xy = i => [STOPS[i] * W, i === 0 ? F - START_H : F];
    function seg(a, b) {
      const [x0, y0] = xy(a), [x2, y2] = xy(b);
      if (Math.min(a, b) === 0) return [x0, y0, x0 + (x2 - x0) * (a === 0 ? .4 : .6), F - START_H - 10, x2, y2];
      return [x0, y0, (x0 + x2) / 2, F - 2 * HEIGHTS[Math.max(a, b)], x2, y2];
    }
    const place = (x, y) => { ball.style.transform = `translate(${x - R}px, ${y - 2 * R}px)`; };
    function mark() {
      marks.forEach((m, k) => m.classList.toggle('on', k === pos - 1));
      rows.forEach((r, k) => r.classList.toggle('is-active', k === pos - 1));
    }
    function layout() {
      W = bouncePath.clientWidth;
      svg.setAttribute('viewBox', `0 0 ${W} 120`);
      let d = `M${xy(1).join(' ')}`;
      for (let i = 2; i < STOPS.length; i++) { const s = seg(i - 1, i); d += ` Q${s[2]} ${s[3]} ${s[4]} ${s[5]}`; }
      trail.setAttribute('d', d);
      floor.setAttribute('x2', W);
      ticks.forEach((t, k) => { const x = STOPS[k + 1] * W; t.setAttribute('x1', x); t.setAttribute('x2', x); });
      if (!busy) place(...xy(pos));
    }
    function step() {
      if (pos === goal) return;
      const next = pos + Math.sign(goal - pos);
      if (reduceMotion.matches) { pos = goal; place(...xy(pos)); mark(); return; }
      busy = true;
      const s = seg(pos, next), t0 = performance.now(), D = 640;
      const frame = now => {
        const t = Math.min(1, (now - t0) / D), u = 1 - t;
        place(u*u*s[0] + 2*u*t*s[2] + t*t*s[4], u*u*s[1] + 2*u*t*s[3] + t*t*s[5]);
        if (t < 1) { requestAnimationFrame(frame); return; }
        pos = next; busy = false; mark();
        ball.classList.remove('land'); void ball.offsetWidth; ball.classList.add('land');
        step();
      };
      requestAnimationFrame(frame);
    }
    const go = target => {
      goal = target;
      if (busy) return;
      if (pos === goal) { mark(); ball.classList.remove('land'); void ball.offsetWidth; ball.classList.add('land'); return; }
      step();
    };

    layout();
    window.addEventListener('resize', layout);
    if ('IntersectionObserver' in window) {
      const rowObserver = new IntersectionObserver(entries => {
        entries.forEach(entry => { if (entry.isIntersecting) go(rows.indexOf(entry.target) + 1); });
      }, {rootMargin:'-40% 0px -45% 0px', threshold:0});
      rows.forEach(row => rowObserver.observe(row));
    }
    marks.forEach((m, k) => m.addEventListener('click', () => {
      go(k + 1);
      rows[k].scrollIntoView({behavior: reduceMotion.matches ? 'auto' : 'smooth', block: 'center'});
    }));
  }
  const dialog=document.querySelector('.image-dialog');
  if (dialog) {
    const dialogImage=dialog.querySelector('.dialog-image');
    const dialogTitle=dialog.querySelector('.dialog-title');
    let trigger=null;
    document.querySelectorAll('[data-enlarge]').forEach(button => button.addEventListener('click', () => {
      trigger=button;dialogImage.src=button.dataset.enlarge;dialogImage.alt=button.dataset.caption;dialogTitle.textContent=button.dataset.caption;dialog.showModal();document.body.classList.add('modal-open');
    }));
    dialog.querySelector('.dialog-close').addEventListener('click',()=>dialog.close());
    dialog.addEventListener('click',event=>{if(event.target===dialog){const r=dialog.getBoundingClientRect();if(event.clientX<r.left||event.clientX>r.right||event.clientY<r.top||event.clientY>r.bottom)dialog.close();}});
    dialog.addEventListener('close',()=>{document.body.classList.remove('modal-open');if(trigger) trigger.focus();});
  }

  // 스크롤 등장: 화면에 들어오는 글 덩어리를 차례로 떠오르게 합니다.
  const root = document.documentElement;
  if (root.classList.contains('reveal-on')) {
    window.__rv = true;
    const targets = [...document.querySelectorAll('.section-head, .document-card, .timeline li, .subheading, .project-card, .filters, .story-row, .working-grid article, .career-item, .skills-table tbody tr, .related, .tool-row, .contact-layout')];
    if (!('IntersectionObserver' in window) || reduceMotion.matches) {
      root.classList.remove('reveal-on');
    } else {
      const revealer = new IntersectionObserver(entries => {
        const entering = entries.filter(e => e.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top || a.boundingClientRect.left - b.boundingClientRect.left);
        entering.forEach((e, i) => {
          e.target.style.setProperty('--d', Math.min(i, 6) * 0.08 + 's');
          e.target.classList.add('in');
          revealer.unobserve(e.target);
        });
      }, {rootMargin: '0px 0px -8% 0px', threshold: 0});
      targets.forEach(el => revealer.observe(el));
    }
  }
})();
