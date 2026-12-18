export default function Footer({ openCart, filter, affiliate }) {
  return (
    <footer className="houseFooter">
      <div className="footGrid">
        <div>
          <a className="word" href="/">
            <img src="/hoj.webp" alt="" width="56" height="56" />
            <span>
              CHRISHÉLLE<small>BY THE HOUSE OF JOSHI</small>
            </span>
          </a>

          <a href="https://thehouseofjoshi.com/">Visit the House ↗</a>
        </div>
        <div>
          <h3>Collections</h3>
          {Object.entries({
            garments: "Apparel",
            books: "Books",
            prints: "Art prints",
            bullion: "Bullion",
          }).map(([id, label]) => (
            <a key={id} href={"/collections/" + id} onClick={() => filter(id)}>
              {label}
            </a>
          ))}
        </div>
        <div>
          <h3>Explore</h3>
          <a href="/creators">Creator’s Corner</a>
          <a href="/account">Profile</a>
          <a href="/tracking">Track order</a>
          <a href="/admin">Owner dashboard</a>
          <a href="/#door-amazon">Amazon Finds</a>
          <a href="/#redemption">Egg redemption</a>
          <button onClick={openCart}>View cart →</button>
        </div>
        <div>
          <h3>Pay on Base</h3>
          <p>
            House orders accept USDC and ETH. Amazon purchases use Amazon
            checkout.
          </p>
          <strong>USDC</strong> <strong>ETH</strong>
        </div>
      </div>
      <div className="footEnd">
        <span>© 2026 CHRISHÉLLE</span>
        <small>
          {affiliate
            ? "As an Amazon Associate we earn from qualifying purchases."
            : "The House earns no commission on Amazon links."}
        </small>
        <a href="#top">Back to top ↑</a>
      </div>
    </footer>
  );
}
