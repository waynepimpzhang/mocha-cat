// 音樂的分段下載（HTTP Range）。Cloudflare Pages 的靜態檔案不支援，iPhone 和「從中間接著播」都需要
export async function onRequest({ request, env }) {
  if (request.method !== 'GET' && request.method !== 'HEAD') return new Response(null, { status: 405, headers: { Allow: 'GET, HEAD' } });
  const src = await env.ASSETS.fetch(new Request(new URL(request.url).toString())), h = new Headers(src.headers);
  if (src.status !== 200 || !(h.get('content-type') || '').startsWith('audio/')) return src;
  const buf = await src.arrayBuffer(), n = buf.byteLength, head = request.method === 'HEAD';
  h.set('Accept-Ranges', 'bytes'); h.set('Cache-Control', 'public, max-age=604800'); h.delete('content-encoding');
  const m = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get('range') || '');
  if (!m || (!m[1] && !m[2])) { h.set('Content-Length', String(n)); return new Response(head ? null : buf, { status: 200, headers: h }); }
  let a = m[1] ? +m[1] : Math.max(0, n - +m[2]), z = m[1] && m[2] ? Math.min(+m[2], n - 1) : n - 1;
  if (a >= n || a > z) { h.set('Content-Range', `bytes */${n}`); h.delete('content-length'); return new Response(null, { status: 416, headers: h }); }
  h.set('Content-Range', `bytes ${a}-${z}/${n}`); h.set('Content-Length', String(z - a + 1));
  return new Response(head ? null : buf.slice(a, z + 1), { status: 206, headers: h });
}
