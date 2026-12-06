// Knowledge-base-only assistant (runs entirely in the browser).
// It retrieves the best-matching clinic articles and answers ONLY with their content.
// If nothing matches well enough, it refuses and the question is escalated to staff.
// Later: keep retrieve() and send the top articles as context to an LLM behind a server proxy.

import type { KBArticle, Lang, Procedure, ToothRecord } from '../data/types';
import { isPersian, normalizeText } from './format';

const STOP = new Set([
  // fa
  'از', 'به', 'با', 'در', 'که', 'را', 'و', 'یا', 'این', 'آن', 'ان', 'من', 'ما', 'شما', 'است', 'هست', 'هستند', 'برای', 'چه', 'چی', 'چطور', 'چگونه',
  'آیا', 'ایا', 'کنم', 'کنید', 'کرد', 'کردم', 'شده', 'شد', 'می', 'میشه', 'میشود', 'میتوانم', 'میتونم', 'بعد', 'قبل', 'دندان', 'دندانم', 'دندونم', 'دندون',
  'سلام', 'لطفا', 'ممنون', 'باید', 'بکنم', 'بدم', 'دارم', 'دارید', 'خود', 'خودم', 'هم', 'یک', 'یه', 'تا', 'اگر', 'اگه', 'چند', 'روز', 'مدت', 'کار', 'بر',
  // en
  'the', 'a', 'an', 'is', 'are', 'to', 'of', 'for', 'my', 'i', 'can', 'do', 'does', 'what', 'how', 'when', 'after', 'before', 'with', 'and', 'or', 'in',
  'on', 'it', 'me', 'you', 'your', 'tooth', 'teeth', 'should', 'will', 'be', 'have', 'has', 'had', 'was', 'there', 'any', 'about', 'please', 'hi', 'hello',
  'thanks', 'from', 'at', 'get', 'got', 'need', 'long', 'much', 'many', 'day', 'days', 'im', 'am', 'just', 'its', 'this', 'that', 'clinic',
]);

// Cross-language and colloquial synonyms → canonical keywords that appear in article tags.
const SYNONYMS: Record<string, string[]> = {
  'عصبکشی': ['عصب'], 'عصب‌کشی': ['عصب'], 'nerve': ['root canal'], 'rct': ['root canal'], 'endo': ['root canal'],
  'کشیدم': ['کشیدن'], 'کشیده': ['کشیدن'], 'pulled': ['extraction'], 'extracted': ['extraction'], 'removed': ['extraction'],
  'پر': ['ترمیم'], 'پرکردگی': ['ترمیم'], 'fill': ['filling'], 'filled': ['filling'],
  'کراون': ['روکش'], 'caps': ['crown'], 'braces': ['ارتودنسی', 'braces'], 'brace': ['braces'], 'ortho': ['orthodontics'],
  'لمینیت': ['لمینت'], 'veneers': ['veneer'], 'whitening': ['bleaching'], 'سفید': ['بلیچینگ'], 'implants': ['implant'],
  'gum': ['لثه'], 'gums': ['لثه'], 'kid': ['children'], 'kids': ['children'], 'son': ['children'], 'daughter': ['children'], 'پسرم': ['کودک'], 'دخترم': ['کودک'], 'بچه‌ام': ['کودک'],
  'price': ['cost'], 'prices': ['cost'], 'expensive': ['cost'], 'گران': ['هزینه'], 'پول': ['هزینه'], 'قیمتش': ['قیمت'],
  'open': ['hours'], 'timing': ['hours'], 'باز': ['ساعت'], 'address': ['آدرس'], 'located': ['address'], 'location': ['address'],
  'eat': ['eat', 'food'], 'غذا': ['خوردن'], 'بخورم': ['خوردن'], 'drink': ['drink'], 'بنوشم': ['آشامیدن'], 'smoke': ['سیگار', 'smoking'], 'smoking': ['سیگار'],
};

// Red-flag symptoms → urgent message. Deliberately simple and conservative.
const RED_FLAGS = [
  /تورم\s*(شدید|زیاد)/, /ورم\s*(صورت|گردن|چشم|شدید)/, /\bتب\b/, /لرز/, /خونریزی\s*(شدید|زیاد|بند نمی|قطع نمی|متوقف نمی)/, /بند نمیاد/, /تنفس|نفس کشیدن/, /بلع|قورت/,
  /تصادف|ضربه/, /swelling (of|in) (my )?(face|neck|eye)/i, /severe swelling/i, /\bfever\b/i, /chills/i, /bleeding (won.?t|will not|doesn.?t) stop/i,
  /heavy bleeding/i, /can.?t (breathe|swallow)/i, /difficulty (breathing|swallowing)/i, /knocked out/i, /accident|trauma/i,
];

export interface Retrieved { article: KBArticle; score: number }

function tokens(q: string): string[] {
  const base = normalizeText(q).split(' ').filter((w) => w.length >= 2 && !STOP.has(w));
  const out = new Set<string>();
  for (const w of base) {
    out.add(w);
    for (const s of SYNONYMS[w] ?? []) out.add(normalizeText(s));
    // light Persian suffix stripping
    for (const suf of ['های', 'ها', 'ام', 'ای', 'م', 'ت', 'ش']) if (w.length > suf.length + 2 && w.endsWith(suf)) out.add(w.slice(0, -suf.length));
  }
  return Array.from(out);
}

const near = (a: string, b: string) => a === b || (a.length >= 3 && b.length >= 3 && (a.startsWith(b) || b.startsWith(a)));

export function retrieve(question: string, kb: KBArticle[], boostProc?: Procedure): Retrieved[] {
  const qn = ' ' + normalizeText(question) + ' ';
  const qt = tokens(question);
  if (!qt.length) return [];
  const docs = kb.map((a) => {
    const tags = a.tags.map(normalizeText);
    const title = normalizeText(a.title.fa + ' ' + a.title.en).split(' ');
    const body = normalizeText([...a.body.fa, ...a.body.en].join(' ')).split(' ');
    return { a, tags, tagWords: tags.flatMap((t) => t.split(' ')), title, body };
  });
  const df = (tok: string) => docs.filter((d) => d.tagWords.some((w) => near(w, tok)) || d.title.some((w) => near(w, tok)) || d.body.some((w) => near(w, tok))).length;
  const N = docs.length;
  const results = docs.map((d) => {
    let score = 0, strong = false;
    for (const tok of qt) {
      const idf = Math.log(1 + N / (1 + df(tok)));
      if (d.tagWords.some((w) => near(w, tok))) { score += 3 * idf; strong = true; }
      if (d.title.some((w) => near(w, tok))) { score += 2 * idf; strong = true; }
      if (d.body.some((w) => near(w, tok))) score += 0.6 * idf;
    }
    for (const tag of d.tags) if (tag.includes(' ') && qn.includes(' ' + tag + ' ')) { score += 4; strong = true; }
    if (boostProc && d.a.procedures?.includes(boostProc)) score += d.a.category === 'care' ? 4 : 2;
    return { article: d.a, score: strong ? score : score * 0.3 };
  });
  return results.filter((r) => r.score > 0).sort((a, b) => b.score - a.score);
}

export const MIN_SCORE = 3.2;

export interface Answer {
  answered: boolean;
  emergency: boolean;
  lang: Lang;
  article?: KBArticle;
  bullets: string[];
  related: KBArticle[];
  toothContext?: { tooth: number; procedure: Procedure; date: string };
}

export function answer(question: string, kb: KBArticle[], uiLang: Lang, toothRecords?: ToothRecord[], tooth?: number): Answer {
  const lang: Lang = isPersian(question) ? 'fa' : /[a-z]/i.test(question) ? 'en' : uiLang;
  const emergency = RED_FLAGS.some((r) => r.test(question));
  let toothContext: Answer['toothContext'];
  if (tooth && toothRecords) {
    const last = toothRecords.filter((r) => r.tooth === tooth && r.status === 'done' && r.procedure !== 'watch').sort((a, b) => b.date.localeCompare(a.date))[0];
    if (last) toothContext = { tooth, procedure: last.procedure, date: last.date };
  }
  const hits = retrieve(question, kb, toothContext?.procedure);
  const top = hits[0];
  if (!top || top.score < MIN_SCORE) return { answered: false, emergency, lang, bullets: [], related: [], toothContext };
  const qt = tokens(question);
  const all = top.article.body[lang];
  let bullets = all;
  if (all.length > 3) {
    const ranked = all.map((s, i) => ({ s, i, k: normalizeText(s).split(' ').filter((w) => qt.some((q) => near(w, q))).length }));
    const picked = ranked.filter((r) => r.k > 0).sort((a, b) => b.k - a.k).slice(0, 3);
    bullets = picked.length ? picked.sort((a, b) => a.i - b.i).map((r) => r.s) : all;
    // always keep warning lines from care articles
    const warn = all.find((s) => /هشدار|Warning|فوراً|straight away/.test(s));
    if (warn && !bullets.includes(warn)) bullets.push(warn);
  }
  const related = hits.slice(1, 4).filter((h) => h.score >= top.score * 0.45 && h.score >= MIN_SCORE).map((h) => h.article);
  return { answered: true, emergency, lang, article: top.article, bullets, related, toothContext };
}

export const SUGGESTIONS: Record<Lang, string[]> = {
  fa: ['بعد از کشیدن دندان کی می‌توانم غذا بخورم؟', 'بعد از عصب‌کشی با کدام سمت بجوم؟', 'از لمینت چطور مراقبت کنم؟', 'ساعات کاری کلینیک چیست؟', 'با براکت ارتودنسی چه چیزهایی نخورم؟', 'هزینه ایمپلنت چقدر است؟'],
  en: ['When can I eat after an extraction?', 'Which side should I chew on after a root canal?', 'How do I look after my veneers?', 'What are your opening hours?', 'What should I avoid eating with braces?', 'How much does an implant cost?'],
};
