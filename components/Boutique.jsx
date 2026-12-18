import Wallet from "./Wallet";
import { useRef, useState } from "react";
export const departments = [
  ["House Originals", "/collections/garments"],
  ["House Finds", "/#door-amazon"],
  ["House Atelier", "/customize"],
  ["House Treasures", "/collections/bullion"],
  ["Creator’s Corner", "/creators"],
  ["Little House", "/collections/kids"],
  ["House Rewards", "/#redemption"],
];
export function Header({ items, openCart }) {
  return (
    <header className="mast">
      <a className="word" href="/">
        <img src="/hoj.webp" alt="" width="56" height="56" />
        <span>
          CHRISHÉLLE<small>BY THE HOUSE OF JOSHI</small>
        </span>
      </a>
      <nav>
        <a href="/#door-house">Shop</a>
        <a href="/showroom">3D Showroom</a>
        <a href="/customize">Atelier</a>
        <a href="/search">Search</a>
        <a href="/wishlist">♡ Wishlist</a>
      </nav>
      <div className="actions">
        <Wallet />
        <button onClick={openCart}>
          Bag · {items.reduce((n, x) => n + x.qty, 0)}
        </button>
      </div>
    </header>
  );
}
export function Showroom({ products, positions }) {
  const [step, move] = useState(0),
    start = useRef(null);
  const i = ((step % 6) + 6) % 6,
    p = products[i];
  return (
    <section className="salon" aria-label="3D showroom">
      <div
        className="scene"
        onPointerDown={(e) => {
          e.currentTarget.setPointerCapture(e.pointerId);
          start.current = e.clientX;
        }}
        onPointerUp={(e) => {
          const d = e.clientX - start.current;
          if (Math.abs(d) > 25) move((s) => s - Math.sign(d));
        }}
      >
        <div
          className="ring"
          style={{
            transform:
              "translateZ(calc(-1 * var(--radius))) rotateY(" +
              -60 * step +
              "deg)",
          }}
        >
          {products.slice(0, 6).map((x, n) => (
            <div
              className="frame"
              key={x.key}
              style={{
                transform:
                  "rotateY(" + n * 60 + "deg) translateZ(var(--radius))",
                backgroundPosition: positions[n],
              }}
            />
          ))}
        </div>
      </div>
      <div className="stepper">
        <button aria-label="Previous product" onClick={() => move(step - 1)}>
          ←
        </button>
        <span aria-live="polite">0{i + 1} / 06</span>
        <button aria-label="Next product" onClick={() => move(step + 1)}>
          →
        </button>
      </div>
      <h2>{p.name}</h2>
      <a className="cta" href={"/products/" + p.key}>
        View product →
      </a>
    </section>
  );
}
export function Studio({ add, products }) {
  const [text, set] = useState("CHÉ"),
    [color, tint] = useState("#ffe5ae"),
    [size, choose] = useState("M");
  const p = products[1];
  return (
    <section className="studio">
      <div className="sample">
        <b style={{ color }}>{text}</b>
      </div>
      <div>
        <h1>House Atelier</h1>
        <p>
          Preview a monogram on the plain pullover. Personalisation is a request
          subject to supplier approval.
        </p>
        <label>
          Monogram
          <input
            value={text}
            maxLength={8}
            onChange={(e) => set(e.target.value)}
          />
        </label>
        <label>
          Ink colour
          <input
            type="color"
            value={color}
            onChange={(e) => tint(e.target.value)}
          />
        </label>
        <label>
          Size
          <select value={size} onChange={(e) => choose(e.target.value)}>
            {p.detailOptions.map((s) => (
              <option key={s}>{s}</option>
            ))}
          </select>
        </label>
        <button
          disabled={!text.trim()}
          onClick={() => add(p, size, "Monogram " + text + " " + color)}
        >
          Add with request
        </button>
      </div>
    </section>
  );
}
