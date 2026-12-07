export const ADMISSIONS_EMAIL = 'school7keys@rbiu.ru';
export const SCHOOL_GRADES = Array.from({ length: 11 }, (_, index) => String(index + 1));
export const QUESTION_LIMIT = 12;
export const QUESTION_LENGTH = 180;

const modes = new Set(['first', 'transfer', 'tour']);
const subjects = {
  first: 'Поступление в первый класс',
  transfer: 'Перевод в «7 ключей»',
  tour: 'Индивидуальная экскурсия',
};

const trimmed = value => String(value ?? '').trim();
const oneLine = value => trimmed(value).replace(/\s+/gu, ' ');

function gradeFits(mode, grade) {
  if (mode === 'first') return grade === '1';
  if (!modes.has(mode)) return false;
  return SCHOOL_GRADES.includes(grade) || (mode === 'tour' && ['unknown', 'preschool'].includes(grade));
}

export function readAdmissionRoute(search, rememberedGrade = '') {
  const params = new URLSearchParams(search);
  const requestedMode = params.get('mode');
  const mode = modes.has(requestedMode) ? requestedMode : 'tour';
  if (mode === 'first') return { mode, grade: '1' };

  const requestedGrade = params.get('grade');
  const grade = requestedGrade ?? rememberedGrade;
  if (gradeFits(mode, grade)) return { mode, grade };
  return { mode, grade: mode === 'tour' ? 'unknown' : '' };
}

export function admissionHref(mode, grade, fragment = '#route') {
  const params = new URLSearchParams({ mode });
  if (grade) params.set('grade', grade);
  return `admission.html?${params}${fragment}`;
}

export function normalizeQuestions(entries) {
  if (!Array.isArray(entries)) return [];
  const questions = new Map();
  for (const entry of entries) {
    if (typeof entry !== 'string') continue;
    const question = oneLine(entry);
    if (!question || question.length > QUESTION_LENGTH) continue;
    const key = question.toLocaleLowerCase('ru');
    if (!questions.has(key)) questions.set(key, question);
    if (questions.size === QUESTION_LIMIT) break;
  }
  return [...questions.values()];
}

export function validateInquiry(data = {}) {
  const errors = {};
  const name = oneLine(data.name);
  const phone = trimmed(data.phone);
  if (name.length < 2 || name.length > 80) errors.name = 'Укажите имя от 2 до 80 символов.';
  if (!/^\+?[\d\s()\-]+$/u.test(phone) || !/^\d{10,15}$/.test(phone.replace(/\D/g, ''))) {
    errors.phone = 'Укажите телефон с кодом города или оператора.';
  }
  if (!gradeFits(data.mode, trimmed(data.grade))) errors.grade = 'Выберите класс из списка.';
  return { valid: Object.keys(errors).length === 0, errors };
}

export function createInquiryDraft(data, questions = []) {
  if (!validateInquiry(data).valid) return null;

  const grade = trimmed(data.grade);
  const gradeLabel = grade === 'preschool' ? 'Предшкола' : `${grade} класс`;
  const route = subjects[data.mode];
  const subject = grade === 'unknown' || data.mode === 'first' ? route : `${route} — ${gradeLabel}`;
  const paragraphs = [
    'Здравствуйте! Хотим познакомиться со школой «7 ключей».',
    `${route}\n${grade === 'unknown' ? 'Класс пока уточняем' : gradeLabel}`,
    `Имя: ${oneLine(data.name)}\nТелефон: ${oneLine(data.phone)}`,
  ];
  const message = trimmed(data.message).slice(0, 1000);
  if (message) paragraphs.push(message);
  const savedQuestions = normalizeQuestions(questions);
  if (savedQuestions.length) {
    paragraphs.push(`Вопросы к экскурсии:\n${savedQuestions.map((question, index) => `${index + 1}. ${question}`).join('\n')}`);
  }

  const body = paragraphs.join('\n\n').toWellFormed();
  const mailto = `mailto:${ADMISSIONS_EMAIL}?subject=${encodeURIComponent(subject)}&body=${encodeURIComponent(body)}`;
  return { subject, body, mailto };
}
