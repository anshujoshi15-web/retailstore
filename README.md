# CHRISHÉLLE by The House of Joshi

React and Next.js Pages Router. Use Node 22 and npm. From this folder run

    npm install
    npm run dev

Open http://127.0.0.1:3000. For production build checks run

    npm run build
    node smoke.cjs
    npm start

The smoke test uses a temporary local file. Product mockups are illustrative. The CSS sprite order matches the six non-bullion products in config.json.

## Local operation

The server creates data.json on first use. Keep this file private and use persistent storage. Set RETAIL_STORE_PATH to change its location. The file store is for local single-process use. Before accepting real funds, use transactional storage, verify the receiving wallet independently, and add payment verification and abuse protection. Payment reports are customer declarations. There is no automatic shipping, NFT burning or BTC payout.

Owner endpoints are disabled unless OWNER_TOKEN is set in .env.local. Use a long random secret and send it only from trusted clients in the Authorization header as Bearer followed by a space and the token. GET /api/orders, /api/quotes, /api/claims and /api/settings require that token. POST /api/settings accepts walletAddress and associatesTag. POST /api/trending/refresh refreshes the curated shelf timestamp. There is no scheduled refresh or public setup panel.

Run node routes.cjs after building to check the storefront routes. The showroom uses CSS 3D with six product mockups. Atelier text is a request for supplier approval. Profiles and wishlists use browser storage. Creator applications, private order tracking and owner tracking updates use the server data file. Redemption records requests only. No loyalty balance, account authentication or automatic blockchain settlement is provided.

## Hosting and wallet connection

Use a managed Next.js Node 22 application with npm run build and npm start. Set RETAIL_STORE_PATH to a persistent writable JSON file outside the web root and use one Node process. Configure a strong private OWNER_TOKEN on the host. Keep customer data and tokens out of Git. Back up the store before redeploying. This single-process file store does not support concurrent replicas.

The connect button discovers browser wallets and reads the public account and chain. Set NEXT_PUBLIC_WALLETCONNECT_PROJECT_ID before building for optional mobile QR pairing. Connection does not sign or transfer assets. For checkout the buyer transfers separately on Base. Review each submitted transaction independently for finality, correct network, token contract, recipient, amount and payer before entering its hash in the owner dashboard. Tracking is enabled only after owner confirmation. No automatic blockchain verification, payouts or NFT burning.
