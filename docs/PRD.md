# NovaWallet — Product Requirements

## Summary
NovaWallet is a responsive, non-custodial wallet interface for users who want a clear overview of Ethereum assets and a simple path into Web3 applications. This is a portfolio and learning project, not a financial service.

## Users
- Web3 newcomers learning how wallets work.
- Testnet users exploring dApps and smart contracts.
- Developers evaluating a clean wallet UX.

## Principles
1. User custody: keys remain in the user's wallet provider.
2. Explicit consent: no transaction is sent without wallet confirmation.
3. Network clarity: identify the active chain and testnet status.
4. Transparency: show recipient, amount, and fee estimate before signing where available.
5. Progressive disclosure: keep the dashboard simple.

## MVP
### Onboarding
- Explain connect-existing-wallet model.
- Connect through supported injected wallet providers.
- Show disconnected, loading, and error states.

### Dashboard
- Display shortened account address and copy action.
- Display active network and testnet indicator.
- Display native asset balance.
- Provide asset and activity sections with loading, empty, and error states.

### Send and receive
- Receive: display public address; QR code in a later milestone.
- Send: validate recipient and amount, show review, request wallet signature, and track transaction status.
- Never request or store a seed phrase or private key.

### Activity
- Show transaction records when a suitable public RPC/indexer is configured.
- Distinguish pending, confirmed, and failed records.

## Out of scope
- Custodial accounts or hosted key storage.
- Fiat on/off ramps.
- Mainnet transactions by default.
- Swaps, staking, lending, bridges, or yield promises.
- Identity document collection.

## Success criteria
- Responsive on mobile and desktop.
- Connected account and active network are obvious.
- Unsupported networks and connection errors are explained.
- Transaction details appear before wallet confirmation.
- No secret material is requested or transmitted.

## Milestones
1. Product foundation and documentation.
2. Responsive visual dashboard.
3. Wallet connection and read-only account data.
4. Sepolia send/receive interactions.
5. Smart-contract learning module and tests.
6. Accessibility, security, and release review.
