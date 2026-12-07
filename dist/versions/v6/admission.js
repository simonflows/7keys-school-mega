import {
  QUESTION_LIMIT,
  admissionHref,
  createInquiryDraft,
  normalizeQuestions,
  readAdmissionRoute,
  validateInquiry,
} from './forms.mjs';

const storageKey = '7keys:v6:tour-questions';
const questionButtons = [...document.querySelectorAll('button[data-question]')];
const questionTools = document.querySelector('[data-question-tools]');
const questionList = document.querySelector('[data-question-list]');
const questionForm = document.querySelector('[data-question-form]');
const questionActions = document.querySelector('[data-question-actions]');
const questionOutput = document.querySelector('[data-question-output]');
const questionText = document.querySelector('[data-question-copy-text]');
const questionStatus = document.querySelector('[data-question-status]') ?? document.createElement('p');
if (!questionStatus.isConnected) {
  questionStatus.className = 'admission-screen-reader';
  questionStatus.setAttribute('role', 'status');
  document.body.append(questionStatus);
}

const inquiry = document.querySelector('[data-admission-inquiry]');
const attachQuestions = document.querySelector('[data-admission-attach]');
const attachCount = document.querySelector('[data-attach-count]');
const draft = document.querySelector('[data-draft]');
const draftMail = document.querySelector('[data-draft-mail]');
const draftPreview = document.querySelector('[data-draft-preview]');
const draftStatus = document.querySelector('[data-draft-status]');

function showStatus(target, text) {
  target.replaceChildren(document.createTextNode(text));
}

function readQuestions(value) {
  try {
    return normalizeQuestions(JSON.parse(value));
  } catch {
    return [];
  }
}

let questions = [];
try {
  questions = readQuestions(localStorage.getItem(storageKey));
} catch {
  // The list remains usable on this page when storage is disabled.
}

function removePreparedDraft() {
  if (!draft) return;
  draft.hidden = true;
  draftMail.removeAttribute('href');
  draftPreview.value = '';
  draftStatus.textContent = '';
}

function getQuestionIndex(question) {
  const [clean] = normalizeQuestions([question]);
  if (!clean) return -1;
  return questions.findIndex(item => item.toLocaleLowerCase('ru') === clean.toLocaleLowerCase('ru'));
}

function renderQuestionItem(question, index) {
  const item = document.createElement('li');
  const title = document.createElement('span');
  const remove = document.createElement('button');
  title.textContent = question;
  remove.type = 'button';
  remove.textContent = 'Убрать';
  remove.setAttribute('aria-label', `Убрать вопрос «${question}»`);
  remove.addEventListener('click', () => {
    saveQuestions(questions.filter((_, position) => position !== index), 'Вопрос убран.');
    const remaining = questionList.querySelectorAll('button');
    (remaining[Math.min(index, remaining.length - 1)] ?? questionForm.elements.question).focus();
  });
  item.append(title, remove);
  return item;
}

function renderQuestions() {
  for (const button of questionButtons) {
    const saved = getQuestionIndex(button.dataset.question) !== -1;
    button.setAttribute('aria-pressed', String(saved));
    if (button.hasAttribute('data-question-short-label')) {
      button.firstElementChild.textContent = saved ? '✓' : '+';
    }
    button.hidden = false;
  }

  const hasQuestions = questions.length > 0;
  for (const badge of document.querySelectorAll('[data-question-count]')) {
    badge.textContent = String(questions.length);
    badge.hidden = !hasQuestions;
  }
  if (questionList) {
    questionList.replaceChildren(...questions.map(renderQuestionItem));
    document.querySelector('[data-question-empty]').hidden = hasQuestions;
    questionList.hidden = !hasQuestions;
    questionActions.hidden = !hasQuestions;
    questionOutput.hidden = true;
  }
  if (attachQuestions) {
    const checkbox = inquiry.elements.includeQuestions;
    if (checkbox.checked) removePreparedDraft();
    checkbox.disabled = !hasQuestions;
    if (!hasQuestions) checkbox.checked = false;
    attachQuestions.hidden = !hasQuestions;
    attachCount.textContent = `(${questions.length})`;
  }
}

function saveQuestions(next, confirmation) {
  questions = normalizeQuestions(next);
  let persisted = true;
  try {
    localStorage.setItem(storageKey, JSON.stringify(questions));
  } catch {
    persisted = false;
  }
  renderQuestions();
  showStatus(questionStatus, persisted ? confirmation : `${confirmation} Браузер не смог сохранить список после закрытия страницы.`);
}

function addQuestion(question) {
  if (questions.length >= QUESTION_LIMIT) {
    showStatus(questionStatus, `В списке поместится ${QUESTION_LIMIT} вопросов. Уберите один, чтобы добавить новый.`);
    return false;
  }
  saveQuestions([...questions, question], 'Вопрос в списке.');
  return true;
}

for (const button of questionButtons) {
  button.addEventListener('click', () => {
    const index = getQuestionIndex(button.dataset.question);
    if (index === -1) addQuestion(button.dataset.question);
    else saveQuestions(questions.filter((_, position) => position !== index), 'Вопрос убран.');
  });
}

window.addEventListener('storage', event => {
  if (event.key === storageKey || event.key === null) {
    questions = readQuestions(event.newValue);
    renderQuestions();
  }
});

async function copyText(target, status, reveal = () => {}) {
  try {
    await navigator.clipboard.writeText(target.value);
    showStatus(status, 'Текст скопирован.');
  } catch {
    reveal();
    target.focus();
    target.select();
    showStatus(status, 'Текст выделен. Скопируйте его с клавиатуры или через меню устройства.');
  }
}

if (questionTools) {
  questionForm.addEventListener('submit', event => {
    event.preventDefault();
    const input = questionForm.elements.question;
    const [question] = normalizeQuestions([input.value]);
    if (!question) {
      showStatus(questionStatus, 'Введите короткий вопрос.');
      input.focus();
      return;
    }
    if (getQuestionIndex(question) !== -1) {
      showStatus(questionStatus, 'Этот вопрос уже в списке.');
      input.focus();
      return;
    }
    if (addQuestion(question)) input.value = '';
    input.focus();
  });
  document.querySelector('[data-copy-questions]').addEventListener('click', () => {
    questionText.value = questions.map((question, index) => `${index + 1}. ${question}`).join('\n');
    copyText(questionText, questionStatus, () => { questionOutput.hidden = false; });
  });
  document.querySelector('[data-print-questions]').addEventListener('click', () => {
    document.documentElement.setAttribute('data-print-tour-sheet', '');
    window.print();
  });
  window.addEventListener('afterprint', () => document.documentElement.removeAttribute('data-print-tour-sheet'));
  questionTools.hidden = false;
}

if (inquiry) {
  const modeSelect = inquiry.elements.mode;
  const gradeSelect = inquiry.elements.grade;
  const modeLinks = [...document.querySelectorAll('[data-admission-mode]')];
  const panels = [...document.querySelectorAll('[data-route-panel]')];
  const actions = [...document.querySelectorAll('[data-admission-action]')];
  let rememberedGrade = '';

  function showFieldError(name, message = '') {
    const control = inquiry.elements[name];
    if (message) control.setAttribute('aria-invalid', 'true');
    else control.removeAttribute('aria-invalid');
    document.getElementById(`admission-error-${name}`).textContent = message;
  }

  function atMode(mode) {
    return readAdmissionRoute(new URLSearchParams({ mode }), rememberedGrade);
  }

  function updateRoute(route) {
    modeSelect.value = route.mode;
    for (const option of gradeSelect.options) {
      option.hidden = route.mode === 'first' && option.value !== '1' ||
        route.mode === 'transfer' && ['unknown', 'preschool'].includes(option.value);
      option.disabled = option.hidden;
    }
    gradeSelect.value = route.grade;
    showFieldError('grade');
    for (const link of modeLinks) {
      const mode = link.dataset.admissionMode;
      if (mode === route.mode) link.setAttribute('aria-current', 'true');
      else link.removeAttribute('aria-current');
      link.href = admissionHref(mode, atMode(mode).grade, `#route-${mode}`);
    }
    for (const panel of panels) panel.hidden = panel.dataset.routePanel !== route.mode;
    for (const action of actions) {
      const mode = action.dataset.admissionAction;
      action.href = admissionHref(mode, atMode(mode).grade, '#visit');
    }
    removePreparedDraft();
  }

  function routeFromLocation() {
    const params = new URLSearchParams(location.search);
    const routeAnchor = /^#route-(first|transfer|tour)$/.exec(location.hash);
    if (!params.has('mode') && routeAnchor) params.set('mode', routeAnchor[1]);
    const memory = history.state?.schoolAdmissionGrade;
    const route = readAdmissionRoute(params, memory);
    rememberedGrade = typeof memory === 'string' ? memory : route.mode === 'first' ? '' : route.grade;
    updateRoute(route);
  }

  function goToRoute(route, fragment, replace = false) {
    const href = admissionHref(route.mode, route.grade, fragment);
    const next = new URL(href, location.href);
    if (replace || next.href !== location.href) {
      const state = { ...history.state, schoolAdmissionGrade: rememberedGrade };
      if (replace) history.replaceState(state, '', href);
      else history.pushState(state, '', href);
    }
    updateRoute(route);
  }

  for (const link of [...modeLinks, ...actions]) {
    link.addEventListener('click', event => {
      if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey || event.defaultPrevented) return;
      const actionMode = link.dataset.admissionAction;
      event.preventDefault();
      goToRoute(atMode(actionMode ?? link.dataset.admissionMode), actionMode ? '#visit' : '#route');
      if (actionMode) {
        const title = document.querySelector('#visit-title');
        title.tabIndex = -1;
        title.focus({ preventScroll: true });
        document.querySelector('#visit').scrollIntoView();
      }
    });
  }

  modeSelect.addEventListener('change', () => goToRoute(atMode(modeSelect.value), location.hash.startsWith('#route-') ? '#visit' : location.hash || '#visit'));
  gradeSelect.addEventListener('change', () => {
    if (modeSelect.value !== 'first') rememberedGrade = gradeSelect.value;
    goToRoute({ mode: modeSelect.value, grade: gradeSelect.value }, location.hash, true);
  });
  window.addEventListener('popstate', routeFromLocation);

  inquiry.addEventListener('input', ({ target }) => {
    if (target.closest('[data-draft]')) return;
    if (['name', 'phone', 'grade'].includes(target.name)) showFieldError(target.name);
    removePreparedDraft();
  });
  inquiry.addEventListener('submit', event => {
    event.preventDefault();
    const data = Object.fromEntries(new FormData(inquiry));
    const { valid, errors } = validateInquiry(data);
    for (const name of ['name', 'phone', 'grade']) showFieldError(name, errors[name]);
    if (!valid) {
      inquiry.elements[Object.keys(errors)[0]].focus();
      return;
    }
    const letter = createInquiryDraft(data, data.includeQuestions ? questions : []);
    draftPreview.value = letter.body;
    draftMail.href = letter.mailto;
    draftStatus.textContent = '';
    draft.hidden = false;
    draft.focus();
  });
  document.querySelector('[data-copy-draft]').addEventListener('click', () => copyText(draftPreview, draftStatus));

  routeFromLocation();
  inquiry.querySelector('[data-inquiry-fields]').disabled = false;
  inquiry.hidden = false;
}

renderQuestions();
