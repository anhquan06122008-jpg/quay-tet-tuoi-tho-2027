// Quẩy Tết Tuổi Thơ 2027 — Landing page interactions & live game progress sync.
(function () {
  'use strict';

  const SAVE_KEY = 'tet-puzzle-save-v1';

  function readSavedRooms() {
    try {
      const raw = localStorage.getItem(SAVE_KEY);
      if (!raw) return {};
      const parsed = JSON.parse(raw);
      return parsed && typeof parsed.rooms === 'object' && parsed.rooms ? parsed.rooms : {};
    } catch {
      return {};
    }
  }

  function renderJourneyAndProgress() {
    if (!globalThis.TetJourney) return;
    const rooms = readSavedRooms();
    const stars = TetJourney.totalStars(rooms);
    const seals = TetJourney.earnedSeals(rooms);
    const earnedSealCount = seals.filter(s => s.unlocked).length;
    const greeting = TetJourney.collectedGreeting(rooms);

    const maxStars = TetJourney.MAX_STARS || 15;
    // Hero progress badge
    const heroPill = document.getElementById('heroProgressPill');
    if (heroPill) {
      heroPill.textContent = stars > 0
        ? `Tiến trình của bạn: ${stars}/${maxStars} ★ · ${earnedSealCount}/5 Ấn →`
        : 'Chưa chơi · Bắt đầu ngay →';
    }

    // Game showcase live progress card
    const starCountEl = document.getElementById('siteStarCount');
    const starBarEl = document.getElementById('siteStarBar');
    const starFillEl = document.getElementById('siteStarFill');
    const greetingEl = document.getElementById('siteGreetingPreview');
    const sealsRow = document.getElementById('siteSealsRow');

    if (starCountEl) starCountEl.textContent = `${stars} / ${maxStars} ★`;
    if (starBarEl) {
      starBarEl.setAttribute('aria-valuemax', String(maxStars));
      starBarEl.setAttribute('aria-valuenow', String(stars));
    }
    if (starFillEl) starFillEl.style.width = `${Math.round((stars / maxStars) * 100)}%`;
    if (greetingEl) greetingEl.textContent = greeting;

    if (sealsRow) {
      sealsRow.replaceChildren();
      seals.forEach(s => {
        const chip = document.createElement('span');
        chip.className = 'seal-chip' + (s.unlocked ? ' is-earned' : '');
        chip.textContent = (s.unlocked ? '✓ ' : '○ ') + s.name;
        sealsRow.appendChild(chip);
      });
    }

    // 5-World Journey cards
    const container = document.getElementById('journeyCards');
    if (!container) return;
    container.replaceChildren();
    TetJourney.worlds.forEach((world, i) => {
      const done = TetJourney.worldDone(rooms, i);
      const wStars = TetJourney.worldStars(rooms, i);
      const card = document.createElement('a');
      card.href = 'lua-nuoc-ai.html';
      card.className = 'journey-card' + (done ? ' world-done' : '');

      const topRow = document.createElement('div');
      topRow.className = 'journey-top-row';
      const number = document.createElement('span');
      number.className = 'journey-number';
      number.textContent = String(i + 1).padStart(2, '0');
      const starBadge = document.createElement('span');
      starBadge.className = 'journey-stars';
      starBadge.textContent = `${wStars}/3 ★`;
      topRow.append(number, starBadge);

      const tag = document.createElement('p');
      tag.className = 'journey-tag';
      tag.textContent = world.tag;

      const title = document.createElement('h4');
      title.textContent = world.name;

      const story = document.createElement('p');
      story.textContent = world.story;

      const seal = document.createElement('div');
      seal.className = 'journey-seal';
      seal.textContent = (done ? '★ Đã mở: ' : '◇ Phần thưởng: ') + world.seal;

      card.append(topRow, tag, title, story, seal);
      container.appendChild(card);
    });
  }

  function wireNavigation() {
    const toggle = document.getElementById('navToggle');
    const nav = document.getElementById('primaryNav');
    if (toggle && nav) {
      const closeNav = () => {
        nav.classList.remove('is-open');
        toggle.setAttribute('aria-expanded', 'false');
        toggle.setAttribute('aria-label', 'Mở trình đơn điều hướng');
      };
      toggle.addEventListener('click', () => {
        const open = nav.classList.toggle('is-open');
        toggle.setAttribute('aria-expanded', String(open));
        toggle.setAttribute('aria-label', open ? 'Đóng trình đơn điều hướng' : 'Mở trình đơn điều hướng');
      });
      nav.querySelectorAll('a').forEach(link => link.addEventListener('click', closeNav));
      document.addEventListener('keydown', e => {
        if (e.key === 'Escape' && nav.classList.contains('is-open')) {
          closeNav();
          toggle.focus();
        }
      });
      document.addEventListener('click', e => {
        if (nav.classList.contains('is-open') && !nav.contains(e.target) && !toggle.contains(e.target)) {
          closeNav();
        }
      });
    }

    // Active nav highlight based on scroll position
    const links = Array.from(document.querySelectorAll('.primary-nav a[href^="#"]'));
    const sections = links
      .map(a => ({ link: a, el: document.querySelector(a.getAttribute('href')) }))
      .filter(item => item.el);

    if ('IntersectionObserver' in window && sections.length) {
      const io = new IntersectionObserver(entries => {
        entries.forEach(entry => {
          if (!entry.isIntersecting) return;
          links.forEach(l => l.classList.remove('is-active'));
          const hit = sections.find(s => s.el === entry.target);
          if (hit) hit.link.classList.add('is-active');
        });
      }, { rootMargin: '-35% 0px -55% 0px' });
      sections.forEach(s => io.observe(s.el));
    }
  }

  function wireShare() {
    const btn = document.getElementById('shareEventBtn');
    const status = document.getElementById('shareStatus');
    if (!btn || !status) return;
    btn.addEventListener('click', async () => {
      const shareData = {
        title: 'Quẩy Tết Tuổi Thơ 2027 | Mario Đại Náo Năm Dê – FPTU HCM',
        text: 'Cùng khám phá sự kiện Quẩy Tết Tuổi Thơ 2027 tại ĐH FPT TP.HCM và thi đấu Đấu Trường AI Mario Đại Náo Năm Dê!',
        url: location.href
      };
      try {
        if (navigator.share) {
          await navigator.share(shareData);
          status.textContent = 'Đã mở hộp thoại chia sẻ.';
          return;
        }
        if (navigator.clipboard && navigator.clipboard.writeText) {
          await navigator.clipboard.writeText(location.href);
          status.textContent = 'Đã sao chép liên kết sự kiện!';
          return;
        }
      } catch {
        // Fall back to prompt message if cancelled or unavailable
      }
      status.textContent = 'Bạn có thể sao chép địa chỉ trên thanh trình duyệt để chia sẻ.';
    });
  }

  function renderLiveSchedule(list) {
    const ol = document.getElementById('liveScheduleTimeline');
    if (!ol || !Array.isArray(list) || !list.length) return;
    ol.replaceChildren();
    for (const s of list) {
      const li = document.createElement('li');
      const t = document.createElement('time');
      t.textContent = s.end_time && s.end_time !== s.start_time ? `${s.start_time} – ${s.end_time}` : s.start_time;
      const box = document.createElement('div');
      const strong = document.createElement('strong');
      strong.textContent = s.title;
      box.append(strong);
      if (s.category) {
        const loc = document.createElement('span');
        loc.className = 'timeline-loc';
        loc.textContent = s.category;
        box.append(loc);
      }
      const p = document.createElement('p');
      p.textContent = s.description || '';
      box.append(p);
      li.append(t, box);
      ol.appendChild(li);
    }
  }

  function wireLiveSchedule() {
    if (!document.getElementById('liveScheduleTimeline')) return;
    if (window.PortalAPI) {
      window.PortalAPI.getSchedules()
        .then(list => { if (list && list.length) renderLiveSchedule(list); })
        .catch(() => {});
      window.PortalAPI.subscribeRealtime({
        onScheduleChange: () => {
          window.PortalAPI.getSchedules()
            .then(list => { if (list && list.length) renderLiveSchedule(list); })
            .catch(() => {});
        }
      });
    }
  }

  async function wireAuthGateAndNav() {
    if (!window.PortalAPI) {
      location.replace('register.html');
      return;
    }
    try {
      const user = await window.PortalAPI.getMe();
      if (!user) {
        location.replace('register.html');
        return;
      }
      if (user.role === 'MEMBER' && user.attendance && user.attendance.status === 'REGISTERED') {
        location.replace('checkin.html');
        return;
      }

      const logoutBtn = document.getElementById('navLogoutBtn');
      const adminLink = document.getElementById('navAdminLink');
      if (adminLink && user.role === 'ADMIN') {
        adminLink.style.display = '';
      }
      if (logoutBtn) {
        logoutBtn.style.display = '';
        logoutBtn.addEventListener('click', async () => {
          logoutBtn.disabled = true;
          logoutBtn.textContent = 'Đang đăng xuất…';
          await window.PortalAPI.logout();
          location.replace('register.html');
        });
      }
      document.documentElement.classList.remove('auth-checking');
    } catch {
      location.replace('register.html');
    }
  }

  renderJourneyAndProgress();
  wireNavigation();
  wireShare();
  wireLiveSchedule();
  wireAuthGateAndNav();
})();
