// backend/store.js — Retail Store data layer (pure Node stdlib).
// The store is 100% dropshipping: no inventory, no stock, nothing held.
// Orders save as "awaiting payment" with the exact amount and the House
// wallet shown. The store never takes payment itself — the customer sends
// the crypto from their own wallet. No Stripe, no Shopify, no card, no fiat.
//
// Data lives in backend/data.json (created on first run from config.json).
// Delete it to reset the demo. Test orders and claims are sandbox-only:
// they do not ship and no crypto moves.
"use strict";

const fs = require("fs");
const path = require("path");
const https = require("https");

const ROOT = process.cwd();
const CONFIG_PATH =
  process.env.RETAIL_STORE_CONFIG || path.join(ROOT, "config.json");
const CONFIG = JSON.parse(fs.readFileSync(CONFIG_PATH, "utf8"));
const STORE_PATH =
  process.env.RETAIL_STORE_PATH || path.join(ROOT, "data.json");

const PRODUCTS = CONFIG.products;
const PRODUCT_MAP = new Map(PRODUCTS.map((p) => [p.key, p]));

function defaultStore() {
  return {
    claims: [],
    lastEthUsd: null,
    lastEthUsdAt: null,
    orders: [],
    quotes: [],
    settings: {
      associatesTag: CONFIG.associates.tag || "",
      walletAddress: CONFIG.wallet.address,
    },
    trending: CONFIG.trending.items.map((t, i) => ({
      amazonUrl: t.amazonUrl,
      category: t.category,
      id: i + 1,
      name: t.name,
      note: t.note,
      rank: t.rank,
      refreshedAt: CONFIG.trending.refreshedAt,
    })),
    trendingRefreshedAt: CONFIG.trending.refreshedAt,
  };
}

function load() {
  try {
    const data = JSON.parse(fs.readFileSync(STORE_PATH, "utf8"));
    // Fill in any missing keys so an older data.json still works.
    const d = defaultStore();
    return {
      creators: Array.isArray(data.creators) ? data.creators : [],
      claims: Array.isArray(data.claims) ? data.claims : d.claims,
      lastEthUsd: data.lastEthUsd ?? d.lastEthUsd,
      lastEthUsdAt: data.lastEthUsdAt ?? d.lastEthUsdAt,
      orders: Array.isArray(data.orders) ? data.orders : d.orders,
      quotes: Array.isArray(data.quotes) ? data.quotes : d.quotes,
      settings: { ...d.settings, ...(data.settings || {}) },
      trending:
        Array.isArray(data.trending) && data.trending.length
          ? data.trending
          : d.trending,
      trendingRefreshedAt: data.trendingRefreshedAt || d.trendingRefreshedAt,
    };
  } catch (e) {
    if (e.code !== "ENOENT") throw e;
    const d = defaultStore();
    save(d);
    return d;
  }
}

function save(data) {
  const tmp = STORE_PATH + "." + process.pid + ".tmp";
  fs.writeFileSync(tmp, JSON.stringify(data), { mode: 0o600 });
  fs.renameSync(tmp, STORE_PATH);
}

// ------------------------------------------------------------------ catalog
function getCatalog() {
  return { products: PRODUCTS.map((p) => ({ ...p })) };
}

function money(cents) {
  return (cents / 100).toFixed(2);
}

// ------------------------------------------------------------------ trending
function getStorefront(data) {
  return {
    associatesTag: data.settings.associatesTag || CONFIG.associates.tag || "",
    trending: data.trending.map((t) => ({ ...t })),
    trendingRefreshedAt: data.trendingRefreshedAt,
    walletAddress: data.settings.walletAddress,
  };
}

// The refresh re-validates the curated roundup-sourced list and re-dates it.
// It does NOT scrape Amazon Movers & Shakers — Amazon blocks the direct
// fetch, and the ranks are the shelf order, not verified live ranks.
// See config.json -> trending.sourceNote and README.md.
function refreshTrending(data) {
  const now = new Date().toISOString();
  data.trending = CONFIG.trending.items.map((t, i) => ({
    amazonUrl: t.amazonUrl,
    category: t.category,
    id: i + 1,
    name: t.name,
    note: t.note,
    rank: t.rank,
    refreshedAt: now,
  }));
  data.trendingRefreshedAt = now;
  save(data);
  return { refreshedAt: now, items: data.trending.length };
}

function trendingUrl(item, associatesTag) {
  if (!associatesTag) return item.amazonUrl;
  const u = new URL(item.amazonUrl);
  u.searchParams.set("tag", associatesTag);
  return u.toString();
}

// ------------------------------------------------------------------ ETH quote
function fetchJson(url, timeoutMs) {
  return new Promise((resolve, reject) => {
    const req = https.get(
      url,
      { headers: { "User-Agent": "house-of-joshi-retail-store/1.0" } },
      (res) => {
        let body = "";
        res.on("data", (c) => {
          body += c;
        });
        res.on("end", () => {
          if (res.statusCode < 200 || res.statusCode >= 300)
            return reject(new Error("HTTP " + res.statusCode));
          try {
            resolve(JSON.parse(body));
          } catch (e) {
            reject(e);
          }
        });
      },
    );
    req.on("error", reject);
    req.setTimeout(timeoutMs || 8000, () => req.destroy(new Error("timeout")));
  });
}

// Live ETH/USD. Primary Coinbase, fallback CoinGecko, then the last-known
// rate saved in data.json. Never invents a rate: if every source fails and
// there is no last-known rate, it throws and ETH checkout must error.
//
// RATE SHAPE (caught by smoke test Dec 8, 2026 — do not reintroduce):
// Coinbase /v2/exchange-rates?currency=ETH returns rates.USD as USD per 1 ETH
// (about 1434.6). It is used AS-IS. An earlier draft inverted it (1 / usd),
// which quoted 0.000697 "USD per ETH" and priced a $49.99 hoodie at 71,714 ETH.
function parseCoinbaseRate(json) {
  const usd =
    json && json.data && json.data.rates && parseFloat(json.data.rates.USD);
  return usd && usd > 0 ? usd : null; // USD per 1 ETH, as returned
}
function parseCoinGeckoRate(json) {
  const usd = json && json.ethereum && parseFloat(json.ethereum.usd);
  return usd && usd > 0 ? usd : null; // USD per 1 ETH, as returned
}
async function getEthUsd(data, force) {
  const now = Date.now();
  const cacheMs = (CONFIG.ethQuote.cacheSeconds || 300) * 1000;
  if (
    !force &&
    data.lastEthUsd &&
    data.lastEthUsdAt &&
    now - Date.parse(data.lastEthUsdAt) < cacheMs
  ) {
    return {
      ethUsd: data.lastEthUsd,
      asOf: data.lastEthUsdAt,
      source: "cache",
    };
  }
  let rate = null;
  let source = null;
  try {
    const cb = await fetchJson(CONFIG.ethQuote.primary);
    rate = parseCoinbaseRate(cb);
    if (rate) source = "coinbase";
  } catch (e) {
    /* fall through to the fallback */
  }
  if (!rate) {
    try {
      const cg = await fetchJson(CONFIG.ethQuote.fallback);
      rate = parseCoinGeckoRate(cg);
      if (rate) source = "coingecko";
    } catch (e) {
      /* fall through to last-known */
    }
  }
  if (!rate && data.lastEthUsd) {
    return {
      ethUsd: data.lastEthUsd,
      asOf: data.lastEthUsdAt,
      source: "last-known",
    };
  }
  if (!rate)
    throw new Error("live ETH rate unavailable and no last-known rate saved");
  const asOf = new Date().toISOString();
  data.lastEthUsd = rate;
  data.lastEthUsdAt = asOf;
  const fresh = load();
  fresh.lastEthUsd = rate;
  fresh.lastEthUsdAt = asOf;
  save(fresh);
  return { ethUsd: rate, asOf, source };
}

// ------------------------------------------------------------------ orders
function validateItems(items) {
  if (!Array.isArray(items) || items.length === 0 || items.length > 30) {
    throw new Error("items must be a non-empty list (max 30)");
  }
  let totalCents = 0;
  const lines = items.map((it) => {
    const p = PRODUCT_MAP.get(it.productKey);
    if (!p) throw new Error("unknown product: " + it.productKey);
    if (p.priceCents === null || p.priceCents === undefined) {
      throw new Error(
        p.name + " is price on request — use a quote request, not checkout",
      );
    }
    const qty = parseInt(it.qty, 10);
    if (!Number.isInteger(qty) || qty < 1 || qty > 20)
      throw new Error("qty must be 1-20 for " + p.key);
    if (p.detailOptions) {
      if (!it.detail || !p.detailOptions.includes(it.detail)) {
        throw new Error(
          p.name +
            " needs a " +
            (p.detailLabel || "detail") +
            " (" +
            p.detailOptions.join(", ") +
            ")",
        );
      }
    }
    totalCents += p.priceCents * qty;
    return {
      design: String(it.design || "").slice(0, 80),
      detail: it.detail || "",
      name: p.name,
      productKey: p.key,
      qty,
      totalCents: p.priceCents * qty,
      unitCents: p.priceCents,
    };
  });
  return { lines, totalCents };
}

function requireStr(v, field, max) {
  if (typeof v !== "string" || v.trim().length === 0)
    throw new Error(field + " is required");
  if (v.length > (max || 600)) throw new Error(field + " is too long");
  return v.trim();
}

async function placeOrder(data, body) {
  const customerName = requireStr(body.customerName, "customerName", 120);
  const email = requireStr(body.email, "email", 200);
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email))
    throw new Error("email does not look like an email address");
  const address = requireStr(body.address, "address", 600);
  const paymentCurrency = body.paymentCurrency;
  if (paymentCurrency !== "USDC" && paymentCurrency !== "ETH") {
    throw new Error("paymentCurrency must be USDC or ETH");
  }
  const { lines, totalCents } = validateItems(body.items);
  const totalUsd = totalCents / 100;

  let paymentAmount;
  let ethUsdRate = null;
  if (paymentCurrency === "USDC") {
    paymentAmount = totalUsd.toFixed(2);
  } else {
    if (body.ethUsdRate && Number(body.ethUsdRate) > 0) {
      ethUsdRate = Number(body.ethUsdRate);
    } else {
      const q = await getEthUsd(data);
      if (q.source === "last-known")
        throw Error("Fresh ETH rate unavailable. Please choose USDC.");
      Object.assign(data, load());
      ethUsdRate = q.ethUsd;
    }
    paymentAmount = (totalUsd / ethUsdRate).toFixed(6);
  }

  const walletAddress = data.settings.walletAddress;
  if (!walletAddress)
    throw new Error(
      "no receiving wallet set — the owner must add it in Store Setup first",
    );

  const order = {
    address,
    createdAt: new Date().toISOString(),
    customerName,
    email,
    ethUsdRate,
    id: data.orders.length + 1,
    items: lines,
    kind: "order",
    note: typeof body.note === "string" ? body.note.slice(0, 600) : "",
    paymentAmount,
    paymentCurrency,
    status: "awaiting payment",
    totalUsd,
    walletAddress,
  };
  data.orders.push(order);
  save(data);
  return order;
}

function markPaymentSent(data, id, txHash) {
  const order = data.orders.find((o) => o.id === id);
  if (!order) throw new Error("order not found: " + id);
  if (order.status !== "awaiting payment" && order.status !== "under review")
    throw Error("Order already processed");
  if (!/^0x[0-9a-f]{64}$/i.test(txHash))
    throw Error("Enter a valid Base transaction hash");
  order.status = "under review";
  if (txHash) order.txHash = String(txHash).slice(0, 200);
  save(data);
  return order;
}

// ------------------------------------------------------------------ quotes (bullion, price on request)
function requestQuote(data, body) {
  const p = PRODUCT_MAP.get(body.productKey);
  if (!p) throw new Error("unknown product: " + body.productKey);
  if (p.priceCents !== null && p.priceCents !== undefined) {
    throw new Error(
      p.name + " has a set price — check out instead of requesting a quote",
    );
  }
  const quote = {
    contact: requireStr(body.contact, "contact", 200),
    createdAt: new Date().toISOString(),
    detail: typeof body.detail === "string" ? body.detail.slice(0, 120) : "",
    id: data.quotes.length + 1,
    kind: "quote",
    name: requireStr(body.name, "name", 120),
    productKey: p.key,
    productName: p.name,
    status: "quote requested",
  };
  data.quotes.push(quote);
  save(data);
  return quote;
}

// ------------------------------------------------------------------ redemption claims
// Flow: grade -> claim ticket -> vault deduction -> paid in BTC.
// This pass records the claim. The vault deduction and BTC payment happen
// at the store counter; BTC payout plumbing is a later build.
function fileClaim(data, body) {
  const claim = {
    btcAddress: requireStr(body.btcAddress, "btcAddress", 160),
    claimTicket:
      typeof body.claimTicket === "string"
        ? body.claimTicket.slice(0, 160)
        : "",
    contact: requireStr(body.contact, "contact", 200),
    createdAt: new Date().toISOString(),
    eggRef: requireStr(body.eggRef, "eggRef", 160),
    holderName: requireStr(body.holderName, "holderName", 120),
    id: data.claims.length + 1,
    status: "claim received",
    verifiedWeight:
      typeof body.verifiedWeight === "string"
        ? body.verifiedWeight.slice(0, 80)
        : "",
    walletAddress:
      typeof body.walletAddress === "string"
        ? body.walletAddress.slice(0, 160)
        : "",
  };
  data.claims.push(claim);
  save(data);
  return claim;
}

// ------------------------------------------------------------------ settings
function updateSettings(data, body) {
  if (body.walletAddress !== undefined) {
    const w = String(body.walletAddress).trim();
    if (w && !/^0x[0-9a-fA-F]{40}$/.test(w))
      throw new Error("walletAddress must be a 0x address (40 hex characters)");
    data.settings.walletAddress = w;
  }
  if (body.associatesTag !== undefined) {
    data.settings.associatesTag = String(body.associatesTag)
      .trim()
      .slice(0, 200);
  }
  save(data);
  return { ...data.settings };
}

module.exports = {
  CONFIG,
  fileClaim,
  getCatalog,
  getEthUsd,
  getStorefront,
  load,
  markPaymentSent,
  money,
  parseCoinGeckoRate,
  parseCoinbaseRate,
  placeOrder,
  refreshTrending,
  requestQuote,
  save,
  trendingUrl,
  updateSettings,
  validateItems,
};
