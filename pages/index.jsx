import { Header, Showroom, Studio, departments } from "../components/Boutique";
import Desk from "../components/Desk";
import Head from "next/head";
import { useState, useRef, useEffect } from "react";
import Footer from "../components/Footer";
import { Request, Cart, money } from "../components/Forms";

export function getServerSideProps() {
  const S = require("../server/store");
  const sf = S.getStorefront(S.load());
  return {
    props: {
      products: S.getCatalog().products,
      affiliate: !!sf.associatesTag,
      finds: sf.trending.map((t) => ({
        ...t,
        amazonUrl: S.trendingUrl(t, sf.associatesTag),
      })),
    },
  };
}
const positions = [
  "0% 0%",
  "50% 0%",
  "100% 0%",
  "0% 100%",
  "50% 100%",
  "100% 100%",
];
const categories = {
  all: "All",
  garments: "Apparel",
  books: "Books",
  prints: "Art Prints",
  bullion: "Bullion",
};
function Product({ p, index, add, toggle, saved }) {
  const [size, choose] = useState(p.detailOptions?.[0] || "");
  return (
    <article className="product" id={p.key}>
      <div
        className="photo"
        style={{ backgroundPosition: positions[index] }}
        onPointerMove={(e) => {
          if (
            e.pointerType !== "mouse" ||
            matchMedia("(prefers-reduced-motion: reduce)").matches
          )
            return;
          const rect = e.currentTarget.getBoundingClientRect();
          e.currentTarget.style.transform =
            "perspective(800px) rotateY(" +
            ((e.clientX - rect.left) / rect.width - 0.5) * 18 +
            "deg) rotateX(" +
            (0.5 - (e.clientY - rect.top) / rect.height) * 18 +
            "deg)";
        }}
        onPointerLeave={(e) => (e.currentTarget.style.transform = "")}
      />
      <h4>
        <a href={"/products/" + p.key}>{p.name}</a>
      </h4>
      <button aria-pressed={saved} onClick={() => toggle(p.key)}>
        {saved ? "♥ Saved" : "♡ Save"}
      </button>
      <p className="price">
        {p.compareAtCents && (
          <span className="compare">{money(p.compareAtCents)}</span>
        )}
        {money(p.priceCents)}
      </p>
      <p className="blurb">{p.blurb}</p>
      {p.detailOptions && (
        <select
          aria-label="Size"
          value={size}
          onChange={(e) => choose(e.target.value)}
        >
          {p.detailOptions.map((s) => (
            <option key={s} value={s}>
              Size {s}
            </option>
          ))}
        </select>
      )}
      <button onClick={() => add(p, size)}>Add to cart</button>
    </article>
  );
}
function Metal({ p }) {
  const [show, toggle] = useState(false);
  return (
    <li className="bullion-row">
      <span
        className="bullion-icon"
        style={{ filter: p.name.includes("Gold") ? "none" : "grayscale(1)" }}
        onPointerDown={(e) => e.currentTarget.setPointerCapture(e.pointerId)}
        onPointerMove={(e) => {
          if (e.buttons)
            e.currentTarget.firstChild.style.transform =
              "rotateY(" + e.clientX * 2 + "deg)";
        }}
        onLostPointerCapture={(e) =>
          (e.currentTarget.firstChild.style.transform = "")
        }
      >
        <span className={"ingot " + (p.name.includes("Coin") ? "coin" : "")}>
          {Array.from({ length: 11 }, (_, i) => (
            <i key={i} style={{ transform: "translateZ(" + (i - 5) + "px)" }}>
              {i === 10
                ? p.name.includes("Gold")
                  ? "Au"
                  : p.name.includes("Silver")
                    ? "Ag"
                    : "Pt"
                : ""}
            </i>
          ))}
        </span>
      </span>
      <div className="bullion-main">
        <h4>{p.name}</h4>
        <p>{p.blurb}</p>
      </div>
      <button onClick={() => toggle(!show)}>
        {show ? "Cancel" : "Request quote"}
      </button>
      {show && (
        <Request
          path="quotes"
          fields={{
            name: "Name",
            contact: "Email or phone",
            detail: "Details (optional)",
          }}
          extra={{ productKey: p.key }}
          label="Send request"
        />
      )}
    </li>
  );
}
export default function Store({
  products,
  finds,
  affiliate,
  view = "",
  slug = "",
}) {
  const [q, query] = useState(""),
    [wish, save] = useState([]);
  useEffect(() => {
    try {
      const v = JSON.parse(localStorage.getItem("hoj-wishlist"));
      if (Array.isArray(v)) save(v);
    } catch {}
  }, []);
  function toggle(key) {
    const next = wish.includes(key)
      ? wish.filter((x) => x !== key)
      : [...wish, key];
    save(next);
    localStorage.setItem("hoj-wishlist", JSON.stringify(next));
  }
  function match(p) {
    return (
      (!view ||
        view === "search" ||
        (view === "wishlist" && wish.includes(p.key)) ||
        (view === "products" && p.key === slug) ||
        (view === "collections" &&
          (p.section === slug ||
            (slug === "kids" && p.key === "coloring-book")))) &&
      [p.name, p.blurb, p.section]
        .join(" ")
        .toLowerCase()
        .includes(q.toLowerCase().trim())
    );
  }

  const [items, setItems] = useState([]),
    [category, filter] = useState("all"),
    [slide, setSlide] = useState(0);
  const dialog = useRef(null);
  useEffect(() => {
    try {
      const saved = JSON.parse(localStorage.getItem("hoj-cart") || "[]");
      if (Array.isArray(saved))
        setItems(
          saved.filter(
            (x) => x && products.some((p) => p.key === x.productKey),
          ),
        );
    } catch {}
  }, [products]);
  function update(next) {
    setItems(next);
    try {
      localStorage.setItem("hoj-cart", JSON.stringify(next));
    } catch {}
  }
  function openCart() {
    dialog.current.showModal();
  }
  function add(p, detail, design = "") {
    const line = items.find(
      (c) =>
        c.productKey === p.key &&
        c.detail === detail &&
        (c.design || "") === design,
    );
    update(
      line
        ? items.map((c) => (c === line ? { ...c, qty: c.qty + 1 } : c))
        : [
            ...items,
            {
              productKey: p.key,
              design,
              detail,
              name: p.name,
              unitCents: p.priceCents,
              qty: 1,
            },
          ],
    );
    openCart();
  }
  const feature = products[slide * 2];
  return (
    <div id="top">
      <Head>
        <title>CHRISHÉLLE | By The House of Joshi</title>
        <meta
          name="description"
          content="Shop dragon apparel, books, artwork and bullion at House of Joshi."
        />
      </Head>
      <Header items={items} openCart={openCart} />
      {!view && (
        <>
          {" "}
          <section className="stage">
            <div
              className={slide ? "art alternate" : "art"}
              style={{
                backgroundPosition: slide ? positions[slide * 2] : undefined,
              }}
            />
            <div className="copy" aria-live="polite">
              <div className="kicker">By The House of Joshi</div>
              <h1>
                {["One House.", "Read the", "Frame your"][slide]}
                <br />
                <em>{["Endless Finds.", "Story.", "Dragon."][slide]}</em>
              </h1>
              <p>
                {
                  [
                    "Everyday essentials. Extraordinary finds.",
                    "House Book · Paperback",
                    "Personalised Canvas · 18 × 24",
                  ][slide]
                }
              </p>
              <a
                className="cta"
                href={"/products/" + feature.key}
                onClick={() => filter(feature.section)}
              >
                Shop {["hoodie", "book", "canvas"][slide]} <span>→</span>
              </a>{" "}
              <span id="feature-price">{money(feature.priceCents)}</span>
            </div>
            <div className="controls">
              <button
                aria-label="Previous"
                onClick={() => setSlide((slide + 2) % 3)}
              >
                ←
              </button>
              0{slide + 1}
              <i />
              03
              <button
                aria-label="Next"
                onClick={() => setSlide((slide + 1) % 3)}
              >
                →
              </button>
            </div>
          </section>
          <div className="depts">
            {departments.map(([title, url]) => (
              <a key={url} href={url}>
                {title}
              </a>
            ))}
          </div>
        </>
      )}
      <main>
        {view === "customize" ? (
          <Studio add={add} products={products} />
        ) : ["tracking", "creators", "admin", "account"].includes(view) ? (
          <Desk view={view} />
        ) : view === "showroom" ? (
          <Showroom products={products} positions={positions} />
        ) : (
          <>
            <section className="door" id="door-house">
              <div className="line">
                <h2>
                  {{
                    wishlist: "My wishlist",
                    search: "Search the store",
                    products: products.find((p) => p.key === slug)?.name,
                    collections: categories[slug] || "Little House",
                  }[view] || "Shop the House"}
                </h2>
                {view === "search" && (
                  <input
                    aria-label="Search"
                    type="search"
                    placeholder="Search products"
                    value={q}
                    onChange={(e) => query(e.target.value)}
                  />
                )}
                {!products.some(match) && (
                  <p>
                    No items here yet. <a href="/">Browse all products</a>
                  </p>
                )}
                <div id="filters" hidden={!!view}>
                  {Object.entries(categories).map(([key, name]) => (
                    <button
                      key={key}
                      aria-pressed={category === key}
                      onClick={() => filter(key)}
                    >
                      {name}
                    </button>
                  ))}
                </div>
              </div>
              <div className="shelves">
                {products.map(
                  (p, i) =>
                    match(p) &&
                    p.section !== "bullion" &&
                    (category === "all" || category === p.section) && (
                      <Product
                        saved={wish.includes(p.key)}
                        toggle={toggle}
                        key={p.key}
                        p={p}
                        index={i}
                        add={add}
                      />
                    ),
                )}
              </div>
              <p className="caption">
                Illustrative mockups · House orders payable in USDC or ETH on
                Base
              </p>
              {products.some((p) => match(p) && p.section === "bullion") &&
                ["all", "bullion"].includes(category) && (
                  <div id="metals">
                    <h3>Bullion · Price on request</h3>
                    <ul className="bullion-list">
                      {products
                        .filter((x) => match(x) && x.section === "bullion")
                        .map((p) => (
                          <Metal key={p.key} p={p} />
                        ))}
                    </ul>
                  </div>
                )}
            </section>
            {!view && (
              <>
                <section className="door" id="door-amazon">
                  <h2>Amazon Finds</h2>
                  <p>
                    Curated picks sold through Amazon.{" "}
                    {affiliate
                      ? "As an Amazon Associate we earn from qualifying purchases."
                      : "These links earn no commission."}
                  </p>
                  <ol className="trending-list">
                    {finds.map((t) => (
                      <li key={t.id}>
                        <span className="trend-rank">{t.rank}</span>
                        <div className="trend-body">
                          <h4>{t.name}</h4>
                          {t.category}
                        </div>
                        <a
                          href={t.amazonUrl}
                          target="_blank"
                          rel="noopener sponsored"
                        >
                          View on Amazon ↗
                        </a>
                      </li>
                    ))}
                  </ol>
                </section>
                <section className="door" id="redemption">
                  <h2>Dragon Egg redemption</h2>
                  <p>
                    This form records a claim for review. It does not transfer
                    funds or burn your NFT.
                  </p>
                  <Request
                    path="claims"
                    fields={{
                      holderName: "Holder name",
                      contact: "Email or phone",
                      eggRef: "Dragon Egg reference",
                      claimTicket: "Claim ticket (optional)",
                      verifiedWeight: "Verified weight (optional)",
                      walletAddress: "Wallet (optional)",
                      btcAddress: "BTC payout address",
                    }}
                    label="Record claim"
                  />
                </section>
              </>
            )}
          </>
        )}
      </main>
      <Footer openCart={openCart} filter={filter} affiliate={affiliate} />
      <Cart dialog={dialog} items={items} update={update} />
    </div>
  );
}
