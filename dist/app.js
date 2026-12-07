const MAIN_ORDER = ['v8', 'v9', 'v10', 'v11', 'v12', 'v13', 'v14', 'v15'];

let versions = [];
let activeId = 'v15';
const frames = new Map();

const stage = document.getElementById('mega-stage');
const menuBtn = document.getElementById('version-menu-btn');
const popover = document.getElementById('version-popover');
const evoToggle = document.getElementById('evo-drawer-toggle');
const evoDrawer = document.getElementById('evo-drawer');
const evoStrip = document.getElementById('evo-strip');
const activeBadge = document.getElementById('active-badge');
const activeTitle = document.getElementById('active-title');
const openLive = document.getElementById('open-live');
const collapseBtn = document.getElementById('collapse-bar');
const restoreBtn = document.getElementById('restore-bar');
const restoreBadge = document.getElementById('restore-badge');

const initialFrame = document.getElementById('frame-v15');
if (initialFrame) frames.set('v15', initialFrame);

function setPopoverOpen(open) {
  popover.hidden = !open;
  menuBtn.setAttribute('aria-expanded', String(open));
}

function setEvoDrawerOpen(open) {
  evoDrawer.hidden = !open;
  evoToggle.setAttribute('aria-expanded', String(open));
}

function syncOpenLive(version) {
  if (!version) return;
  const frame = frames.get(version.id);
  let href = version.entry;
  try {
    const cur = frame?.contentWindow?.location?.href;
    if (cur && cur.includes(`versions/${version.id}/`)) href = cur;
  } catch { /* fallback */ }
  openLive.href = href;
}

function selectVersion(id, { push = true, closeMenu = true } = {}) {
  const version = versions.find((v) => v.id === id) || versions[0];
  if (!version) return;

  activeId = version.id;
  activeBadge.textContent = version.short;
  activeTitle.textContent = version.title;
  restoreBadge.textContent = version.short;
  document.title = `${version.title} — 7 ключей`;

  const inMain = version.family === 'main';
  evoStrip.hidden = !inMain;
  if (inMain) setEvoDrawerOpen(true);

  document.querySelectorAll('[data-select-version]').forEach((el) => {
    const targetId = el.dataset.selectVersion;
    const isMatch = targetId === activeId || (el.classList.contains('mega-item--lead') && inMain);
    el.classList.toggle('is-active', isMatch);
  });

  let frame = frames.get(activeId);
  if (!frame) {
    frame = document.createElement('iframe');
    frame.className = 'mega-frame';
    frame.id = `frame-${activeId}`;
    frame.dataset.frame = activeId;
    frame.title = `${version.title} — школа 7 ключей`;
    frame.addEventListener('load', () => {
      if (activeId === version.id) {
        stage.setAttribute('aria-busy', 'false');
        syncOpenLive(version);
      }
    });
    frame.src = version.entry;
    frames.set(activeId, frame);
    stage.appendChild(frame);
  }

  for (const [fId, el] of frames) {
    el.hidden = fId !== activeId;
  }

  syncOpenLive(version);

  if (push) {
    const url = new URL(location.href);
    if (activeId === 'v15') url.searchParams.delete('v');
    else url.searchParams.set('v', activeId);
    history.pushState({ v: activeId }, '', url);
  }

  if (closeMenu) setPopoverOpen(false);
}

async function boot() {
  try {
    const res = await fetch('versions.json');
    versions = await res.json();
  } catch {
    versions = [{ id: 'v15', short: 'v15', title: 'Финальный сайт · v15', family: 'main', entry: 'versions/v15/index.html', path: 'versions/v15/' }];
  }

  if (initialFrame) {
    initialFrame.addEventListener('load', () => syncOpenLive(versions.find((v) => v.id === 'v15')));
  }

  const reqV = new URLSearchParams(location.search).get('v');
  if (reqV && versions.some((v) => v.id === reqV)) {
    selectVersion(reqV, { push: false, closeMenu: true });
  } else {
    selectVersion('v15', { push: false, closeMenu: true });
  }
}

menuBtn.addEventListener('click', (e) => {
  e.stopPropagation();
  setPopoverOpen(popover.hidden);
});

evoToggle.addEventListener('click', () => {
  setEvoDrawerOpen(evoDrawer.hidden);
});

document.addEventListener('click', (e) => {
  const selectBtn = e.target.closest('[data-select-version]');
  if (selectBtn) {
    selectVersion(selectBtn.dataset.selectVersion);
    return;
  }
  if (!popover.hidden && !e.target.closest('.mega-menu-wrap')) {
    setPopoverOpen(false);
  }
});

document.addEventListener('keydown', (e) => {
  if (e.key === 'Escape' && !popover.hidden) {
    setPopoverOpen(false);
    menuBtn.focus();
  }
});

document.querySelector('[data-evo-prev]')?.addEventListener('click', () => {
  const idx = MAIN_ORDER.indexOf(activeId);
  if (idx > 0) selectVersion(MAIN_ORDER[idx - 1], { closeMenu: false });
});

document.querySelector('[data-evo-next]')?.addEventListener('click', () => {
  const idx = MAIN_ORDER.indexOf(activeId);
  if (idx >= 0 && idx < MAIN_ORDER.length - 1) selectVersion(MAIN_ORDER[idx + 1], { closeMenu: false });
});

document.querySelectorAll('.mega-width-btn').forEach((btn) => {
  btn.addEventListener('click', () => {
    const w = btn.dataset.width;
    stage.dataset.width = w;
    document.querySelectorAll('.mega-width-btn').forEach((b) => {
      const on = b === btn;
      b.classList.toggle('is-active', on);
      b.setAttribute('aria-pressed', String(on));
    });
  });
});

collapseBtn.addEventListener('click', () => {
  document.body.classList.add('is-bar-collapsed');
  restoreBtn.hidden = false;
  setPopoverOpen(false);
});

restoreBtn.addEventListener('click', () => {
  document.body.classList.remove('is-bar-collapsed');
  restoreBtn.hidden = true;
});

window.addEventListener('popstate', () => {
  const v = new URLSearchParams(location.search).get('v') || 'v15';
  selectVersion(v, { push: false });
});

boot();
