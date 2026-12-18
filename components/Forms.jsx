import { useState } from "react";
export const money = (n) => "$" + (n / 100).toFixed(2);
export function Request({ path, fields, extra = {}, children, label, onDone }) {
  const [notice, setNotice] = useState(""),
    [busy, setBusy] = useState(false);
  async function submit(e) {
    e.preventDefault();
    const form = e.currentTarget;
    setBusy(true);
    try {
      const r = await fetch("/api/" + path, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          ...Object.fromEntries(new FormData(form)),
          ...extra,
        }),
      });
      const data = await r.json();
      if (!r.ok) throw Error(data.error || "Please try again.");
      form.reset();
      setNotice(
        path.endsWith("payment-sent")
          ? "Payment report recorded. Verification is pending."
          : "Request recorded • #" + data.id,
      );
      onDone?.(data);
    } catch (error) {
      setNotice(error.message);
    } finally {
      setBusy(false);
    }
  }
  return (
    <form className="form" onSubmit={submit}>
      {Object.entries(fields).map(([name, text]) => (
        <label key={name}>
          {text}
          <input
            name={name}
            type={name === "email" ? "email" : "text"}
            required={!text.includes("optional")}
          />
        </label>
      ))}
      {children}
      <button disabled={busy}>{busy ? "Saving…" : label}</button>
      <p role="status">{notice}</p>
    </form>
  );
}
export function Cart({ dialog, items, update }) {
  const [order, setOrder] = useState(null);
  return (
    <dialog ref={dialog} className="cart-drawer" aria-label="Shopping cart">
      <div className="cart-head">
        <h3>Your cart</h3>
        <button onClick={() => dialog.current.close()}>Close ×</button>
      </div>
      <div className="cart-body">
        {order && (
          <section>
            <h3>Order #{order.id}</h3>
            <p>
              Send {order.paymentAmount} {order.paymentCurrency} on Base to
            </p>
            <p>{order.walletAddress}</p>
            <p>Save your private tracking code · {order.receipt}</p>
            <Request
              path={"orders/" + order.id + "/payment-sent"}
              fields={{ txHash: "Base transaction hash" }}
              label="Submit for verification"
              extra={{ receipt: order.receipt }}
            />
            <button onClick={() => setOrder(null)}>Dismiss receipt</button>
          </section>
        )}
        {!items.length && !order && <p>Your cart is empty.</p>}
        {!!items.length && (
          <>
            <ul id="cart-items">
              {items.map((c, i) => (
                <li key={i}>
                  {c.name} {c.design} {c.detail} × {c.qty} ·{" "}
                  {money(c.qty * c.unitCents)}
                  <button
                    aria-label={"Remove " + c.name}
                    onClick={() => update(items.filter((x) => x !== c))}
                  >
                    ×
                  </button>
                </li>
              ))}
            </ul>
            <h3>
              Total {money(items.reduce((n, c) => n + c.unitCents * c.qty, 0))}
            </h3>
            <Request
              path="orders"
              fields={{
                customerName: "Name",
                email: "Email",
                address: "Shipping address",
                note: "Dragon reference or note (optional)",
              }}
              extra={{ items }}
              label="Place order"
              onDone={(o) => {
                setOrder(o);
                update([]);
              }}
            >
              <label>
                Payment on Base
                <select name="paymentCurrency">
                  <option>USDC</option>
                  <option>ETH</option>
                </select>
              </label>
            </Request>
          </>
        )}
      </div>
    </dialog>
  );
}
