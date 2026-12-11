import { describe, expect, it } from 'vitest';
import { cleanEvent, examPath } from '../../src/lib/analytics';

describe('analytics', () => {
  it('builds virtual exam paths', () => {
    expect(examPath('python', 'simulation')).toBe('/exam/python/simulation/');
    expect(examPath('csharp', 'topic', 'basics', 'variables')).toBe('/exam/csharp/topic/basics/variables/');
  });

  it('drops the bare exam page view and strips query strings', () => {
    expect(cleanEvent({ type: 'pageview', url: 'https://x.app/exam/?lang=python&mode=mixed' }, '/')).toBeNull();
    expect(cleanEvent({ type: 'pageview', url: 'https://x.app/exam/python/mixed/' }, '/')).toEqual({
      type: 'pageview',
      url: 'https://x.app/exam/python/mixed/',
    });
    expect(cleanEvent({ type: 'pageview', url: 'https://x.app/python/?a=1#top' }, '/')?.url).toBe('https://x.app/python/');
    expect(cleanEvent({ type: 'event', url: 'https://x.app/exam/' }, '/')?.url).toBe('https://x.app/exam/');
  });
});
