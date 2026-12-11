/**
 * Anonymous visit counts with Vercel Web Analytics (cookieless, no user data).
 *
 * - PUBLIC_ANALYTICS=vercel turns it on. astro.config sets it for Vercel production builds.
 * - Page views are free on the Hobby plan. The URL already names the language and chapter
 *   (/python/<chapter>/<topic>/). The exam page has no such URL, so each exam is counted as a
 *   virtual page view: /exam/<lang>/<mode>/[<chapter>/[<topic>/]].
 * - Custom events (language picked, question types tried) need a Vercel Pro plan, so they are
 *   sent only when PUBLIC_VERCEL_CUSTOM_EVENTS=1. Properties are only content ids, never answers.
 */
import { inject, pageview, track, type BeforeSendEvent } from '@vercel/analytics';
import { href } from './url';

const enabled = import.meta.env.PUBLIC_ANALYTICS === 'vercel';
const customEvents = enabled && import.meta.env.PUBLIC_VERCEL_CUSTOM_EVENTS === '1';

/** Drop query strings and hashes, and the bare exam page (it is sent as a virtual path instead). */
export function cleanEvent(event: BeforeSendEvent, base = href('/')): BeforeSendEvent | null {
  const url = new URL(event.url);
  if (event.type === 'pageview' && url.pathname === `${base}exam/`) return null;
  url.search = '';
  url.hash = '';
  return { ...event, url: url.toString() };
}

export function initAnalytics(): void {
  if (!enabled || typeof window === 'undefined') return;
  inject({ mode: 'production', framework: 'astro', beforeSend: (e) => cleanEvent(e) });
}

/** Virtual path for an exam, e.g. /exam/python/topic/basics/variables/. */
export function examPath(lang: string, mode: string, chapter?: string, topic?: string): string {
  const parts = ['exam', lang, mode, chapter, topic].filter((p): p is string => !!p);
  return href(`/${parts.map(encodeURIComponent).join('/')}/`);
}

export function trackExamView(lang: string, mode: string, chapter?: string, topic?: string): void {
  if (!enabled) return;
  const path = examPath(lang, mode, chapter, topic);
  pageview({ route: path, path });
  if (customEvents) track('exam_start', { lang, mode });
}

const triedTypes = new Set<string>();
/** One event per question type per exam (not per answer), to keep the event count low. */
export function trackQuestionType(examId: string, lang: string, type: string): void {
  if (!customEvents) return;
  const key = `${examId}:${type}`;
  if (triedTypes.has(key)) return;
  triedTypes.add(key);
  track('question_type', { lang, type });
}
