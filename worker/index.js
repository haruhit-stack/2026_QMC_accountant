export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if(url.pathname === "/api/health") {
      return Response.json({ status: 'ok'});
    }

  if(url.pathname.startsWith('/api/')) {
    return Response.json(
      { error: 'このAPIはまだ実装されてません'},
      { status: 404 }
    );
  }

  return env.ASSETS.fetch(request);
 }
};