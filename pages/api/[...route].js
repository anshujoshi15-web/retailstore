import S from "../../server/store";
import { randomUUID } from "node:crypto";
export const config = { api: { bodyParser: { sizeLimit: "180kb" } } };
export default async function handler(req, res) {
  res.setHeader("Cache-Control", "no-store");
  const path = req.query.route.join("/"),
    method = req.method,
    data = S.load();
  const send = (x) => res.json({ ok: true, ...x });
  const fail = (status, error) => res.status(status).json({ error });
  const privateRoute =
    ["dashboard", "settings", "trending/refresh", "prices"].includes(path) ||
    (method === "GET" && ["orders", "quotes", "claims"].includes(path));
  if (
    privateRoute &&
    (!process.env.OWNER_TOKEN ||
      req.headers.authorization !== "Bearer " + process.env.OWNER_TOKEN)
  )
    return fail(403, "Owner access required");
  try {
    if (method === "GET") {
      if (path === "catalog") return send(S.getCatalog());
      if (path === "storefront") {
        const sf = S.getStorefront(data);
        return send({
          ...sf,
          trending: sf.trending.map((t) => ({
            ...t,
            amazonUrl: S.trendingUrl(t, sf.associatesTag),
          })),
        });
      }
      if (path === "eth-quote") return send(await S.getEthUsd(data));
      if (privateRoute && data[path]) return send({ [path]: data[path] });
    }
    if (method === "POST") {
      if (!req.headers["content-type"]?.startsWith("application/json"))
        return fail(415, "JSON required");
      const b = req.body;
      if (path === "track" || path === "dashboard") {
        const admin = path === "dashboard";
        const list = data.orders.filter(
          (o) =>
            admin ||
            (o.id === Number(b.id) && o.receipt && o.receipt === b.receipt),
        );
        if (!admin && !list.length)
          return fail(404, "Check your order and receipt code");
        if (admin && (b.tracking || b.verify)) {
          const order = list.find((o) => o.id === Number(b.id));
          if (!order) return fail(404, "Order not found");
          if (b.verify) {
            if (
              order.status !== "under review" ||
              !order.txHash ||
              order.txHash !== b.verify
            )
              return fail(
                400,
                "Enter the exact hash after checking the transfer",
              );
            if (
              list.some(
                (x) =>
                  x.id !== order.id &&
                  x.verified &&
                  x.txHash?.toLowerCase() === order.txHash.toLowerCase(),
              )
            )
              return fail(409, "Transfer already credited");
            order.verified = true;
            order.status = "paid";
          }
          if (b.tracking) {
            if (!order.verified) return fail(400, "Confirm payment first");
            order.tracking = String(b.tracking).slice(0, 180);
            order.status = "shipped";
          }
          S.save(data);
        }
        return send({
          orders: list.map(
            ({
              id,
              status,
              tracking,
              txHash,
              paymentCurrency,
              paymentAmount,
              walletAddress,
              items,
              address,
              customerName,
              email,
              note,
            }) => ({
              ...(admin
                ? {
                    txHash,
                    paymentCurrency,
                    paymentAmount,
                    walletAddress,
                    items,
                    address,
                    customerName,
                    email,
                    note,
                  }
                : {}),
              id,
              status,
              tracking,
            }),
          ),
          ...(admin
            ? {
                creators: data.creators || [],
                claims: data.claims.length,
                quotes: data.quotes.length,
              }
            : {}),
        });
      }
      if (path === "creators") {
        if (
          ![b.name, b.email, b.portfolio].every(
            (x) => typeof x === "string" && x.trim() && x.length < 501,
          ) ||
          !/^https?:/.test(b.portfolio)
        )
          return fail(400, "Provide your name, email and portfolio URL");
        const id = randomUUID();
        (data.creators ??= []).push({
          id,
          name: b.name,
          email: b.email,
          portfolio: b.portfolio,
        });
        S.save(data);
        return send({ id });
      }
      if (path === "orders") {
        const order = await S.placeOrder(data, { ...b, ethUsdRate: undefined });
        order.receipt = randomUUID();
        S.save(data);
        return send(order);
      }
      const match = path.match(/^orders\/(\d+)\/payment-sent$/);
      if (match) {
        const id = Number(match[1]);
        if (
          !b.receipt ||
          !data.orders.some((o) => o.id === id && o.receipt === b.receipt)
        )
          return fail(403, "Order receipt required");
        S.markPaymentSent(data, id, b.txHash);
        return send({ status: "under review" });
      }
      if (path === "quotes") return send(S.requestQuote(data, b));
      if (path === "claims") return send(S.fileClaim(data, b));
      if (path === "settings") return send(S.updateSettings(data, b));
      if (path === "trending/refresh") return send(S.refreshTrending(data));
    }
    return fail(404, "Unknown route");
  } catch (e) {
    return fail(400, e.message);
  }
}
