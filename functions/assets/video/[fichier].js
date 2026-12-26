// Cloudflare Pages Function : lecture partielle (Range) des vidéos.
// Nécessaire pour Safari / iPhone et pour avancer dans la vidéo : les fichiers statiques de Pages répondent toujours en entier.
export async function onRequestGet({ request, env }) {
  const complet = await env.ASSETS.fetch(new Request(request.url));
  if (complet.status !== 200) return complet;

  const entetes = new Headers(complet.headers);
  entetes.set("Accept-Ranges", "bytes");
  entetes.set("Cache-Control", "public, max-age=86400");

  const plage = /^bytes=(\d*)-(\d*)$/.exec(request.headers.get("Range") || "");
  if (!plage || (!plage[1] && !plage[2])) return new Response(complet.body, { status: 200, headers: entetes });

  const donnees = await complet.arrayBuffer();
  const total = donnees.byteLength;
  const debut = plage[1] ? Number(plage[1]) : Math.max(0, total - Number(plage[2]));
  const fin = plage[1] && plage[2] ? Math.min(Number(plage[2]), total - 1) : total - 1;
  if (debut >= total || debut > fin) {
    return new Response(null, { status: 416, headers: { "Content-Range": `bytes */${total}` } });
  }
  entetes.set("Content-Range", `bytes ${debut}-${fin}/${total}`);
  entetes.set("Content-Length", String(fin - debut + 1));
  return new Response(donnees.slice(debut, fin + 1), { status: 206, headers: entetes });
}
