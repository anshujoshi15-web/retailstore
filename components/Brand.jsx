export default function Brand() {
  return (
    <a className="word" href="/">
      {process.env.NEXT_PUBLIC_HAS_WORDMARK === "true" ? (
        <img className="fullWordmark" src="/chrishelle.png" width="1774" height="887"
          alt="CHRISHÉLLE by The House of Joshi" />
      ) : (
        <>
          <img src="/hoj.webp" alt="" width="56" height="56" />
          <span>CHRISHÉLLE<small>BY THE HOUSE OF JOSHI</small></span>
        </>
      )}
    </a>
  );
}
