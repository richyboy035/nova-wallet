# NovaWallet

A premium, non-custodial Web3 wallet experience for exploring digital assets and interacting with Ethereum.

**Status:** Early development · Testnet-first · Portfolio project

NovaWallet is a learning and portfolio project. It connects to an existing wallet provider; it does not create, collect, or store recovery phrases or private keys.

## Product goals
- Connect an existing wallet through a trusted browser wallet provider.
- Display the connected account, network, and native asset balance.
- Provide clear receive, send, and transaction activity entry points.
- Support Ethereum Sepolia during development.
- Keep wallet operations explicit, reviewable, and user-approved.

## Stack
- React + TypeScript + Vite
- Tailwind CSS
- wagmi + viem
- Solidity + Hardhat (planned)
- Ethereum Sepolia testnet

## Repository layout
```text
frontend/     React application
contracts/    Solidity contracts and tests
docs/         Product and technical documentation
```

## Run locally
```bash
cd frontend
npm install
npm run dev
```

## Safety
- Never enter a recovery phrase or private key into NovaWallet.
- Keys remain with the connected wallet provider.
- Users must verify network, recipient, amount, and fee before approving transactions.
- Testnet assets have no real-world value.
- Do not use experimental contracts with real funds.

## Roadmap
- [x] Repository initialized
- [x] Product and architecture documentation
- [x] Responsive dashboard foundation
- [ ] Wallet connection and account state
- [ ] Sepolia network and balance display
- [ ] Send/receive flows with explicit review states
- [ ] Solidity learning contract and automated tests
- [ ] Accessibility, security review, and deployment

## License
MIT.
