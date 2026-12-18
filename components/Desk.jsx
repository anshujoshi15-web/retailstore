import { useState } from "react";
import { Request } from "./Forms";
export default function Desk({ view }) {
  const [result, show] = useState(null),
    [err, say] = useState("");
  async function send(e) {
    e.preventDefault();
    const b = Object.fromEntries(new FormData(e.currentTarget)),
      owner = view === "admin";
    try {
      const r = await fetch("/api/" + (owner ? "dashboard" : "track"), {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: owner ? "Bearer " + b.token : "",
        },
        body: JSON.stringify(
          owner ? { id: b.id, tracking: b.tracking, verify: b.verify } : b,
        ),
      });
      const data = await r.json();
      if (!r.ok) throw Error(data.error);
      show(data);
      say("");
    } catch (error) {
      say(error.message);
      show(null);
    }
  }
  if (view === "creators")
    return (
      <>
        <h1>Creator’s Corner</h1>
        <p>Send your portfolio for review by the House.</p>
        <Request
          path="creators"
          fields={{
            name: "Artist name",
            email: "Email",
            portfolio: "Portfolio URL",
          }}
          label="Apply"
        />
      </>
    );
  if (view === "account")
    return (
      <>
        <h1>My profile</h1>
        <p>Saved only on this device.</p>
        <form
          onSubmit={(e) => {
            e.preventDefault();
            localStorage.setItem("profile", e.target.elements.nickname.value);
            say("Saved");
          }}
        >
          <input
            name="nickname"
            aria-label="Display name"
            required
            placeholder="Display name"
            ref={(el) => {
              if (el && !el.value)
                el.value = localStorage.getItem("profile") || "";
            }}
          />
          <button>Save</button>
          {err}
        </form>
        <a href="/tracking">Track an order →</a>
      </>
    );
  const admin = view === "admin";
  return (
    <>
      <h1>{admin ? "Owner dashboard" : "Track your order"}</h1>
      <form className="form" onSubmit={send}>
        <label>
          Order number
          <input name="id" required={!admin} type="number" />
        </label>
        {admin ? (
          <>
            <label>
              Owner token
              <input type="password" name="token" required />
            </label>
            <label>
              After independently verifying the Base transfer, enter its full
              hash to mark paid
              <input name="verify" />
            </label>
            <label>
              Carrier reference (optional)
              <input name="tracking" />
            </label>
          </>
        ) : (
          <label>
            Private receipt code
            <input name="receipt" required />
          </label>
        )}
        <button>{admin ? "Load or update tracking" : "Track order"}</button>
      </form>
      <p role="status">{err}</p>
      {result && (
        <>
          {admin && (
            <p>
              {result.claims} claims · {result.quotes} quotes
            </p>
          )}
          {result.orders.map((o) => (
            <article key={o.id}>
              #{o.id} · {o.status} · {o.tracking || "No tracking yet"}
              {admin && (
                <>
                  <p>
                    {o.paymentAmount} {o.paymentCurrency} → {o.walletAddress}
                  </p>
                  <p>{o.txHash}</p>
                  <p>
                    {o.customerName} · {o.email} · {o.address}
                  </p>
                  {o.items.map((x, i) => (
                    <p key={i}>
                      {x.qty} × {x.name} {x.detail} {x.design}
                    </p>
                  ))}
                  {o.note}
                </>
              )}
            </article>
          ))}
          {result.creators?.map((c) => (
            <article key={c.id}>
              {c.name} · {c.email} · {c.portfolio}
            </article>
          ))}
        </>
      )}
    </>
  );
}
