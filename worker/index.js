export default {
  async fetch(request, env) {
    const url = new URL(request.url);

    if(url.pathname === "/api/health") {
      return Response.json({ status: 'ok'});
    }

  if(
    url.pathname === "/api/transactions" && request.method === 'GET'
  ) {
    try{
      const { results } = await env.DB.prepare(
        "SELECT * FROM transactions ORDER BY timestamp DESC"      ).all();

        const transactions = results.map((row) => ({
          id: row.id,
          timestamp: row.timestamp,
          amount: row.amount,
          received: row.received,
          change: row.change,
          items: JSON.parse(row.items_json)
        })
      );
      return Response.json( transactions );
      } catch (error) {
        console.error(error);

      return Response.json(
        { error: '会計履歴の取得に失敗しました' },
        { status: 500 }
      );
    }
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