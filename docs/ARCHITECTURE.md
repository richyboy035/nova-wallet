# NovaWallet — Architecture & Security

## System boundary
The browser app is the wallet client. A connected wallet extension or mobile wallet is responsible for key custody and transaction signing. NovaWallet must not request or store seed phrases or private keys.

## Frontend
- React + TypeScript + Vite.
- wagmi for React wallet and chain hooks.
- viem for typed Ethereum clients and utilities.
- Keep UI components separate from chain access hooks and services.

## Chain strategy
- Development network: Ethereum Sepolia.
- Read-only RPC access for chain reads.
- Writes initiated through the connected wallet and approved by the user.
- Verify chain ID before network-specific actions.
- RPC endpoints configured through environment variables; never commit provider credentials.

## Suggested modules
```text
src/
  app/          app providers and routing
  components/   reusable UI
  features/     dashboard, assets, activity, send, receive
  hooks/        wallet and chain hooks
  lib/          wagmi/viem configuration
  types/        shared TypeScript types
  styles/       global styles and design tokens
```

## Security requirements
- Never collect a recovery phrase or private key.
- Never log secrets or sensitive wallet data.
- Validate addresses and amounts before preparing transactions.
- Display chain, destination, amount, and fee estimates before wallet confirmation.
- Treat RPC responses and token metadata as untrusted input.
- Avoid unsafe HTML rendering.
- Keep dependencies current and run audits before releases.

## Environment variables
Only public client configuration belongs in Vite variables; anything exposed to the browser is public.
```env
VITE_WALLETCONNECT_PROJECT_ID=
VITE_SEPOLIA_RPC_URL=
```
Never put private keys, seed phrases, backend secrets, or privileged API tokens in frontend environment variables.
