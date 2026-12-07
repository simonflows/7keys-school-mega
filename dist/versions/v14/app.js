import { validateInquiry, createMailto } from './forms.mjs';
document.documentElement.classList.remove('no-js');

const menuButton = document.querySelector('.menu-toggle');
const navigation = document.querySelector('.site-nav');
const siteHeader = document.querySelector('.site-header');
function updateMenuBounds(){
  const bottom=siteHeader.getBoundingClientRect().bottom;
  document.documentElement.style.setProperty('--v3-nav-top',`${bottom}px`);
  if(menuButton?.getAttribute('aria-expanded')==='true')navigation.style.top=`${bottom}px`;
}
updateMenuBounds();
if(typeof ResizeObserver==='function')new ResizeObserver(updateMenuBounds).observe(siteHeader);
window.addEventListener('resize',updateMenuBounds,{passive:true});
window.addEventListener('scroll',()=>{
  if(menuButton?.getAttribute('aria-expanded')==='true'||document.querySelector('.nav-dropdown[open]'))updateMenuBounds();
},{passive:true});
function closeMenu() {
  menuButton?.setAttribute('aria-expanded', 'false');
  menuButton?.setAttribute('aria-label', 'Открыть меню');
  navigation?.classList.remove('is-open');
  document.body.classList.remove('menu-open');
}
menuButton?.addEventListener('click', () => {
  const open = menuButton.getAttribute('aria-expanded') !== 'true';
  menuButton.setAttribute('aria-expanded', String(open));
  menuButton.setAttribute('aria-label', open ? 'Закрыть меню' : 'Открыть меню');
  navigation.classList.toggle('is-open', open);
  if (open) updateMenuBounds();
  document.body.classList.toggle('menu-open', open);
});
navigation?.addEventListener('click', event => {
  if (event.target.closest('a')) closeMenu();
});
document.addEventListener('keydown', event => {
  if (event.key === 'Escape') {
    const focusedDropdown=document.activeElement?.closest('.nav-dropdown[open]');
    document.querySelectorAll('.nav-dropdown[open]').forEach(details => { details.open = false; });
    if (menuButton?.getAttribute('aria-expanded') === 'true') { closeMenu(); menuButton.focus(); }
    else focusedDropdown?.querySelector('summary')?.focus();
  }
  if (event.key === 'Tab' && menuButton?.getAttribute('aria-expanded') === 'true') {
    const controls = [...navigation.querySelectorAll('a,summary,button')].filter(node => node.getClientRects().length);
    const last = controls.at(-1);
    if (!event.shiftKey && document.activeElement === last) { event.preventDefault(); menuButton.focus(); }
    if (event.shiftKey && document.activeElement === menuButton) { event.preventDefault(); last?.focus(); }
  }
});
document.addEventListener('click', event => {
  if (!event.target.closest('.nav-dropdown')) document.querySelectorAll('.nav-dropdown[open]').forEach(details => { details.open = false; });
});
for(const dropdown of document.querySelectorAll('.nav-dropdown')){
  dropdown.addEventListener('focusout',event=>{if(!dropdown.contains(event.relatedTarget))dropdown.open=false;});
  dropdown.addEventListener('toggle',()=>{if(dropdown.open)updateMenuBounds();});
}
const desktopMedia = window.matchMedia('(min-width:761px)');
desktopMedia.addEventListener('change', event => { if (event.matches) closeMenu(); });
function updateTabOrientation() {
  for (const list of document.querySelectorAll('.vertical-tabs')) list.setAttribute('aria-orientation', desktopMedia.matches ? 'vertical' : 'horizontal');
}
updateTabOrientation();
desktopMedia.addEventListener('change', updateTabOrientation);

const form = document.querySelector('#inquiry-form');
let admissionTabs;
for (const group of document.querySelectorAll('[data-tabs]')) {
  const tabs = [...group.querySelectorAll('[role=tab]')];
  const panels = [...group.querySelectorAll('[role=tabpanel]')];
  for (const panel of panels) {
    panel.tabIndex = 0;
    panel.addEventListener('focus', () => panel.scrollIntoView({ block: 'start', behavior: 'instant' }));
  }
  function select(tab) {
    for (const button of tabs) {
      button.setAttribute('aria-selected', String(button === tab));
      button.tabIndex = button === tab ? 0 : -1;
    }
    for (const panel of panels) panel.hidden = panel.id !== tab.getAttribute('aria-controls');
  }
  const isAdmission = group.hasAttribute('data-admission-tabs');
  if (isAdmission) {
    const defaultTab = tabs.find(tab => tab.getAttribute('aria-selected') === 'true');
    admissionTabs = {
      defaultMode: defaultTab?.dataset.tab,
      selectMode(mode) {
        const tab = tabs.find(candidate => candidate.dataset.tab === mode);
        if (tab) select(tab);
      }
    };
  }
  function activate(tab) {
    if (isAdmission && form) setInquiryMode(tab.dataset.tab, true);
    else select(tab);
  }
  group.addEventListener('click', event => {
    const tab = event.target.closest('[role=tab]');
    if (tabs.includes(tab)) activate(tab);
  });
  group.addEventListener('keydown', event => {
    if (!tabs.includes(event.target)) return;
    const vertical = event.target.closest('[role=tablist]').getAttribute('aria-orientation') === 'vertical';
    const next = vertical ? 'ArrowDown' : 'ArrowRight';
    const prev = vertical ? 'ArrowUp' : 'ArrowLeft';
    let index = tabs.indexOf(event.target);
    if (event.key === next) index = (index + 1) % tabs.length;
    else if (event.key === prev) index = (index - 1 + tabs.length) % tabs.length;
    else if (event.key === 'Home') index = 0;
    else if (event.key === 'End') index = tabs.length - 1;
    else return;
    event.preventDefault();
    activate(tabs[index]);
    tabs[index].focus();
  });
}

const setInquiryMode = form ? setupInquiry(form, admissionTabs) : null;

function setupInquiry(form, admissionTabs) {
  const grade = form.elements.grade;
  const radios = [...form.querySelectorAll('input[name=mode]')];
  const defaultMode = admissionTabs?.defaultMode ?? radios.find(radio => radio.defaultChecked)?.value ?? 'tour';
  const output = document.getElementById('form-result');
  const emailLink = document.getElementById('email-link');
  const copyButton = document.getElementById('copy-inquiry');
  const preview = document.getElementById('inquiry-preview');
  const gradeError = document.getElementById('error-grade');
  let currentMode;
  const gradesByMode = new Map();

  function resetPrepared() {
    output.hidden = true;
    emailLink.removeAttribute('href');
    copyButton.textContent = 'Скопировать текст';
    preview.textContent = '';
  }
  function updateGradeRules(mode) {
    for (const option of grade.options) {
      option.disabled = mode === 'first' ? option.value !== '1' : mode === 'transfer' && option.value === 'preschool';
    }
    if (mode === 'first') grade.value = '1';
    else if (mode !== currentMode) grade.value = gradesByMode.get(mode) ?? '';
  }
  function selectMode(mode, recordHistory = false) {
    const selected = radios.find(radio => radio.value === mode);
    if (!selected) return;
    if (currentMode && currentMode !== mode) gradesByMode.set(currentMode, grade.value);
    selected.checked = true;
    admissionTabs?.selectMode(mode);
    updateGradeRules(mode);
    if (currentMode === mode) return;
    currentMode = mode;
    grade.removeAttribute('aria-invalid');
    gradeError.textContent = '';
    resetPrepared();
    if (recordHistory) {
      const url = new URL(location.href);
      url.searchParams.set('mode', mode);
      history.pushState(null, '', url);
    }
  }
  function restoreMode() {
    const mode = new URLSearchParams(location.search).get('mode');
    selectMode(radios.some(radio => radio.value === mode) ? mode : defaultMode);
  }
  for (const radio of radios) radio.addEventListener('change', () => {
    if (radio.checked) selectMode(radio.value, true);
  });
  window.addEventListener('popstate', restoreMode);
  window.addEventListener('pageshow', event => { if (event.persisted) restoreMode(); });
  for (const control of form.querySelectorAll('input,select,textarea')) control.addEventListener('input', () => {
    const error = document.getElementById(`error-${control.name}`);
    if (error) { error.textContent = ''; control.removeAttribute('aria-invalid'); }
    resetPrepared();
  });
  grade.addEventListener('change', resetPrepared);
  form.addEventListener('submit', event => {
    event.preventDefault();
    const fields = new FormData(form);
    const data = Object.fromEntries(fields);
    const topics = fields.getAll('topic');
    if (topics.length) data.message = [data.message?.trim(), 'Хотим обсудить: ' + topics.join(', ') + '.'].filter(Boolean).join('\n\n');
    const result = validateInquiry(data);
    for (const field of ['name','phone','grade']) {
      document.getElementById(`error-${field}`).textContent = result.errors[field] || '';
      if (result.errors[field]) form.elements[field].setAttribute('aria-invalid','true');
      else form.elements[field].removeAttribute('aria-invalid');
    }
    if (!result.valid) { form.elements[Object.keys(result.errors)[0]].focus(); return; }
    const href = createMailto(data);
    emailLink.href = href;
    const body = new URL(href).searchParams.get('body');
    preview.textContent = body;
    output.hidden = false;
    output.focus();
  });
  copyButton.addEventListener('click', async () => {
    const draft = preview.textContent;
    try {
      await navigator.clipboard.writeText(draft);
      if (preview.textContent === draft) copyButton.textContent = 'Текст скопирован';
    } catch {
      if (preview.textContent !== draft) return;
      const range = document.createRange();
      range.selectNodeContents(preview);
      const selection = window.getSelection();
      selection.removeAllRanges(); selection.addRange(range);
      copyButton.textContent = 'Выделено — нажмите Ctrl+C';
    }
  });
  restoreMode();
  try {
    const saved = sessionStorage.getItem('sevenKeysInterests');
    if (saved && form.elements.message && !form.elements.message.value.trim()) {
      form.elements.message.value = `Интересны занятия: ${saved}.`;
    }
  } catch { /* ignore storage restrictions */ }
  form.querySelector('.inquiry-fields').disabled = false;
  form.querySelector('[data-form-unavailable]').hidden = true;
  return selectMode;
}
