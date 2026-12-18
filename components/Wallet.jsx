import { useEffect, useRef, useState } from "react";
const projectId = process.env.NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID;
let mobile;
async function walletConnect() {
  const { EthereumProvider } = await import("@walletconnect/ethereum-provider");
  mobile ??= await EthereumProvider.init({
    projectId,
    chains: [8453],
    showQrModal: true,
    metadata: {
      name: "CHRISHÉLLE",
      description: "By The House of Joshi",
      url: location.origin,
      icons: [],
    },
  });
  if (!mobile.session) await mobile.connect();
  return mobile;
}
export default function Wallet() {
  const modal = useRef(null),
    [provider, setProvider] = useState(null),
    [address, account] = useState(""),
    [chain, network] = useState(""),
    [msg, say] = useState(""),
    [busy, wait] = useState(false),
    [choices, list] = useState([]);
  function clear() {
    account("");
    network("");
    setProvider(null);
    sessionStorage.removeItem("boutique.wallet");
  }
  useEffect(() => {
    const wallets = new Map();
    function found({ detail }) {
      if (!detail?.provider?.request) return;
      wallets.set(detail.info.uuid, detail);
      list([...wallets.values()]);
    }
    window.addEventListener("eip6963:announceProvider", found);
    window.dispatchEvent(new Event("eip6963:requestProvider"));
    const key = sessionStorage.getItem("boutique.wallet");
    if (key === "browser" && window.ethereum)
      connect(window.ethereum, key, true);
    else if (key && wallets.has(key))
      connect(wallets.get(key).provider, key, true);
    else if (key === "mobile" && projectId) connect(null, key, true);
    return () => window.removeEventListener("eip6963:announceProvider", found);
  }, []);
  useEffect(() => {
    if (!provider) return;
    const change = (a) => (a?.length ? account(a[0]) : clear());
    provider.on?.("accountsChanged", change);
    provider.on?.("chainChanged", network);
    provider.on?.("disconnect", clear);
    return () => {
      for (const [event, handler] of [
        ["accountsChanged", change],
        ["chainChanged", network],
        ["disconnect", clear],
      ])
        provider.removeListener?.(event, handler);
    };
  }, [provider]);
  async function connect(p, key, restore = false) {
    wait(true);
    say("");
    try {
      if (key === "mobile") {
        modal.current?.close();
        if (restore && !mobile) {
          const { EthereumProvider } =
            await import("@walletconnect/ethereum-provider");
          mobile = await EthereumProvider.init({
            projectId,
            chains: [8453],
            showQrModal: true,
          });
          if (!mobile.session) return clear();
        }
        p = await walletConnect();
      }
      if (!p?.request)
        throw Error(
          "Open this site in your wallet browser or enable a browser wallet.",
        );
      const [a] = await p.request({
        method:
          restore || key === "mobile" ? "eth_accounts" : "eth_requestAccounts",
      });
      if (!a) return clear();
      network(await p.request({ method: "eth_chainId" }));
      account(a);
      setProvider(p);
      sessionStorage.setItem("boutique.wallet", key);
      modal.current?.close();
    } catch (e) {
      if (!restore) {
        say(
          e.code === 4001
            ? "Connection declined."
            : e.message || "Please try again.",
        );
        if (!modal.current.open) modal.current.showModal();
      }
    } finally {
      wait(false);
    }
  }
  return (
    <>
      <button
        className="connect"
        disabled={busy}
        onClick={() => {
          say("");
          modal.current.showModal();
        }}
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.7"
          aria-hidden="true"
        >
          <path d="M21 9V6H5a2 2 0 0 1 0-4h13v4M3 4v15a2 2 0 0 0 2 2h16v-5" />
          <rect x="14" y="10" width="9" height="6" rx="2" />
          <circle cx="17" cy="13" r=".5" />
        </svg>
        {busy
          ? "Connecting…"
          : address
            ? address.slice(0, 6) + "…" + address.slice(-4)
            : "Connect Wallet"}
      </button>
      <dialog ref={modal} className="walletPanel" aria-label="Wallet">
        <button
          className="exit"
          aria-label="Close"
          onClick={() => modal.current.close()}
        >
          ×
        </button>
        <h2>{address ? "Your wallet" : "Connect Wallet"}</h2>
        {address ? (
          <>
            <p>{address}</p>
            <p>
              {Number(chain) === 8453
                ? "Base connected"
                : "Switch to Base in your wallet before paying."}
            </p>
            <button
              onClick={async () => {
                try {
                  if (provider === mobile) await provider.disconnect();
                  clear();
                  modal.current.close();
                } catch {
                  say("Disconnect from your wallet settings.");
                }
              }}
            >
              Disconnect from site
            </button>
          </>
        ) : (
          <>
            <p>
              Share your public address. Connecting won’t sign a message or send
              funds.
            </p>
            {choices.length ? (
              choices.map(({ info, provider: p }) => (
                <button key={info.uuid} onClick={() => connect(p, info.uuid)}>
                  {info.name}
                </button>
              ))
            ) : (
              <button onClick={() => connect(window.ethereum, "browser")}>
                Browser wallet
              </button>
            )}
            {projectId && (
              <button onClick={() => connect(null, "mobile")}>
                WalletConnect · QR or mobile
              </button>
            )}
          </>
        )}
        <p role="status">{msg}</p>
      </dialog>
    </>
  );
}
