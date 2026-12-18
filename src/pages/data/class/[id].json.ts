import type { APIRoute, GetStaticPaths } from 'astro';
import { getClasses } from '../../../lib/content';

/** What an exam started from a class page needs: the class's topics and the concepts it hasn't learned. */
export const getStaticPaths: GetStaticPaths = () => getClasses().map((c) => ({ params: { id: c.id } }));

export const GET: APIRoute = ({ params }) => {
  const c = getClasses().find((x) => x.id === params.id)!;
  const body = { id: c.id, lang: c.lang, topics: c.topics.map((t) => `${t.chapter}/${t.topic}`), exclude: c.exclude ?? [] };
  return new Response(JSON.stringify(body), { headers: { 'Content-Type': 'application/json' } });
};
