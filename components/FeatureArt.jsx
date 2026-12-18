export default function FeatureArt({ slide }) {
  if (!slide) return <div className="art" aria-hidden="true" />;
  const book = slide === 1;
  return (
    <svg className="art scene" viewBox="0 0 1983 793" preserveAspectRatio="none" aria-hidden="true">
      <defs>
        <clipPath id="featureProduct">
          <path d={book
            ? "M1141 64 L1393 24 1413 32 1413 476 1393 482 1141 460Z"
            : "M593 541 L609 534 948 580 948 964 608 990 593 985Z"} />
        </clipPath>
        <linearGradient id="prism">
          {["#623de7","#fe89ed","#fff7b4","#58eeff","#af70ff","#ff569c","#fff296","#49dfee","#ad38ef"].map((color,i) =>
            <stop key={color} offset={i/8} stopColor={color} />)}
        </linearGradient>
        <radialGradient id="glint">
          <stop stopColor="white" />
          <stop offset="1" stopColor="#ffdc93" stopOpacity="0" />
        </radialGradient>
      </defs>
      <image href="/sky.webp" width="1983" height="793" />
      <Orbit book={book} />
      <g transform={book ? "translate(1440 351) scale(1.34) translate(-1277 -253)" : "translate(1440 366) scale(1.39) translate(-770 -762)"}>
        <image href="/grid.webp" width="1536" height="1024" clipPath="url(#featureProduct)" />
      </g>
      <Orbit book={book} front />
    </svg>
  );
}

function Orbit({ book, front }) {
  const arc = front
    ? "M968 571 C933 760 1430 598 1792 463 C1430 628 890 814 968 571Z"
    : "M968 571 C1020 360 1865 -13 1852 215 Q1848 298 1580 446 Q1800 304 1797 219 C1792 74 1050 392 968 571Z";
  return (
    <g transform={book ? "translate(0 39)" : undefined}>
      <path d={arc} fill="url(#prism)" stroke="#ffb4dc" strokeWidth="3" />
      <path d={front
        ? "M968 571 C933 760 1430 598 1792 463"
        : "M968 571 C1020 360 1865 -13 1852 215 Q1848 298 1580 446"}
        fill="none" stroke="white" strokeWidth="4" />
      <path d={front
        ? "M968 571 C905 803 1430 621 1792 463"
        : "M968 571 C1047 389 1802 64 1804 218 Q1807 304 1580 446"}
        fill="none" stroke="#a21cb0" strokeOpacity=".55" strokeWidth="6" />
      <g transform={front ? "translate(1110 666)" : "translate(1784 159)"}>
        <circle r="48" fill="url(#glint)" />
        <path fill="white" d="M0 -22 Q2 -2 31 0 Q2 2 0 22 Q-2 2 -31 0 Q-2 -2 0 -22" />
      </g>
    </g>
  );
}
