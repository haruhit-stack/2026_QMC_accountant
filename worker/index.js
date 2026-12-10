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

  if(url.pathname === "/api/transactions" && request.method === 'POST') {
    let transaction;

    try {
      transaction = await request.json();
    } catch (error) {
      return Response.json(
        { error: '送信データが正しいJSONではありません' },
        { status: 400 }
      );
  }

  if(
    transaction === null ||
    typeof transaction !== 'object' ||
    Array.isArray(transaction) 
  ) {
    return Response.json(
      { error: '会計データはオブジェクトで送信してください' },
      { status: 400 }
    );
  }
  if (
    typeof transaction.id !== 'string' ||
    transaction.id.trim() === ''
  ) {
    return Response.json(
      { error: '会計IDがただしくありません' },
      { status: 400 }
    );
  }
  if (
  typeof transaction.timestamp !== 'string' ||
  !Number.isFinite(Date.parse(transaction.timestamp))
) {
  return Response.json(
    { error: '会計日時が正しくありません' },
    { status: 400 }
  );
}
if (
  !Number.isSafeInteger(transaction.amount) ||
  !Number.isSafeInteger(transaction.received) ||
  !Number.isSafeInteger(transaction.change) ||
  transaction.amount < 0 ||
  transaction.received < 0 ||
  transaction.change < 0
) {
  return Response.json(
    { error: '金額は0以上の整数で指定してください' },
    { status: 400 }
  );
}
if (
  transaction.received < transaction.amount ||
  transaction.change !== transaction.received - transaction.amount
) {
  return Response.json(
    { error: '受け取りまたはお釣りが会計金額と一致しません' },
    { status: 400 }
  );
}
if (
  !Array.isArray(transaction.items) ||
  transaction.items.length === 0
) {
  return Response.json(
    { error: '商品を1件以上指定してください' },
    { status: 400 }
  );
}
for (const item of transaction.items) {
  if (
    item === null ||
    typeof item !== 'object' ||
    Array.isArray(item) 
  ) {
    return Response.json(
      { error: '商品の形式が正しくありません' },
      { status: 400 }
    );
  }


if (
  typeof item.name !== 'string' ||
  item.name.trim() === '' ||
  !Number.isSafeInteger(item.price) ||
  !Number.isSafeInteger(item.quantity) ||
  item.quantity <= 0
) {
  return Response.json(
    { error: '商品名・単価・数量が正しくありません' },
    { status: 400 }
  );
}
}
const calculatedTotal = transaction.items.reduce(
  (total, item) => total + item.price * item.quantity,
  0
);

if (
  !Number.isSafeInteger(calculatedTotal) ||
  calculatedTotal !== transaction.amount
) {
  return Response.json(
    { error: '商品の合計と会計金額が一致しません' },
    { status: 400 }
  );
}

try {
  const result = await env.DB.prepare(`
    INSERT INTO transactions (
      id, timestamp, amount, received, change, items_json
    )
    VALUES (?, ?, ?, ?, ?, ?)
    ON CONFLICT(id) DO NOTHING
  `)
  .bind(
    transaction.id,
    transaction.timestamp,
    transaction.amount,
    transaction.received,
    transaction.change,
    JSON.stringify(transaction.items)
  ).run();

  if(result.meta.changes === 0) {
    const existing = await env.DB.prepare(
      'SELECT * FROM transactions WHERE id = ?'
    ).bind(transaction.id).first();

    const sameTransaction =
    existing !== null &&
    existing.timestamp === transaction.timestamp &&
    existing.amount === transaction.amount &&
    existing.received === transaction.received &&
    existing.change === transaction.change &&
    existing.items_json === JSON.stringify(transaction.items);

    if(sameTransaction) {
      return Response.json(
        { status: 'already_saved', id: transaction.id },
        { status: 200 }
      );
    }
    return Response.json(
      { error: '同じ会計IDで異なる内容が送信されています' },
      { status: 409 }
    );
  }

  return Response.json(
    { status: 'success', id: transaction.id },
    { status: 201 }
  );
} catch (error) {
  console.error(error);

  return Response.json(
    { error: '会計の保存に失敗しました' },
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