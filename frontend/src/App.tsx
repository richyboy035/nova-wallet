import { useEffect, useState } from "react";
import { useAccount, useBalance, useChainId, useConnect, useDisconnect, useSendTransaction, useWaitForTransactionReceipt, useSwitchChain, usePublicClient } from "wagmi";
import { formatEther, isAddress, parseEther } from "viem";
import { QRCodeSVG } from "qrcode.react";
import { formatActivityDate, loadTransactionDetails, loadWalletActivity, loadWalletAssets, SEPOLIA_EXPLORER, type TransactionDetails, type WalletActivity, type WalletAsset } from "./lib/explorer";
import {
  ArrowDownLeft, ArrowUpRight, Bell, ChevronDown, CircleHelp, Copy,
  CreditCard, ExternalLink, Eye, EyeOff, LayoutDashboard, LogOut,
  Menu, MoreHorizontal, Plus, RefreshCw, Search, Settings, ShieldCheck, Sparkles,
  Wallet, X, Zap, type LucideIcon,
} from "lucide-react";

const primaryNav: { label: string; Icon: LucideIcon }[] = [
  { label: "Overview", Icon: LayoutDashboard },
  { label: "My assets", Icon: Wallet },
  { label: "Activity", Icon: Zap },
];

function App() {
  const [showSplash, setShowSplash] = useState(true);
  const [authMode, setAuthMode] = useState<"signin" | "signup">("signup");
  const [balanceVisible, setBalanceVisible] = useState(true);
  const [activeNav, setActiveNav] = useState("Overview");
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState("Connect a wallet to view live Sepolia balances and on-chain activity");
  const [actionMode, setActionMode] = useState<"send" | "receive" | null>(null);
  const [recipient, setRecipient] = useState("");
  const [sendAmount, setSendAmount] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const [walletAssets, setWalletAssets] = useState<WalletAsset[]>([]);
  const [walletActivity, setWalletActivity] = useState<WalletActivity[]>([]);
  const [explorerLoading, setExplorerLoading] = useState(false);
  const [explorerError, setExplorerError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);
  const [isRefreshing, setIsRefreshing] = useState(false);
  const [selectedActivity, setSelectedActivity] = useState<WalletActivity | null>(null);
  const [transactionDetails, setTransactionDetails] = useState<TransactionDetails | null>(null);
  const [detailsLoading, setDetailsLoading] = useState(false);
  const [sendValidationError, setSendValidationError] = useState("");
  const [estimatedNetworkFee, setEstimatedNetworkFee] = useState("");
  const [isReviewingSend, setIsReviewingSend] = useState(false);
  const { address, isConnected } = useAccount();
  useEffect(() => {
    const splashTimer = window.setTimeout(() => setShowSplash(false), 1250);
    return () => window.clearTimeout(splashTimer);
  }, []);

  const { connectAsync, connectors, isPending: isConnecting } = useConnect();
  const { disconnect } = useDisconnect();
  const { sendTransaction, data: transactionHash, isPending: isSending, error: sendError } = useSendTransaction();
  const { data: transactionReceipt, isLoading: isConfirming } = useWaitForTransactionReceipt({ hash: transactionHash });
  const { switchChain, isPending: isSwitching } = useSwitchChain();
  const chainId = useChainId();
  const { data: nativeBalance, isLoading: balanceLoading, refetch: refetchBalance } = useBalance({ address, chainId: 11155111 });
  const publicClient = usePublicClient({ chainId: 11155111 });
  const balanceText = isConnected ? (balanceLoading ? "Loading…" : nativeBalance ? Number(formatEther(nativeBalance.value)).toFixed(5) : "0.00000") : "—";
  const assets = isConnected && chainId === 11155111 ? [
    { symbol: "ETH", name: "Ethereum", amount: balanceText, value: "Native", change: "—", tone: "violet", mark: "Ξ" },
    ...walletAssets.map((asset, index) => ({ symbol: asset.symbol, name: asset.name, amount: asset.amount, value: "Token", change: "—", tone: index % 2 ? "blue" : "purple", mark: asset.symbol.slice(0, 1).toUpperCase() })),
  ] : [];
  const networkText = chainId === 11155111 ? "Sepolia testnet" : isConnected ? "Unsupported network" : "Sepolia testnet";
  const amountIsValid = /^\d+(\.\d{1,18})?$/.test(sendAmount) && Number(sendAmount) > 0;
  const hasEnoughBalance = Boolean(nativeBalance && amountIsValid && parseEther(sendAmount || "0") < nativeBalance.value);
  const canReviewSend = isConnected && chainId === 11155111 && isAddress(recipient) && amountIsValid && hasEnoughBalance && !balanceLoading && !isReviewingSend;

  useEffect(() => {
    if (!isConnected || !address || chainId !== 11155111) {
      setWalletAssets([]); setWalletActivity([]); setExplorerError(""); setExplorerLoading(false);
      return;
    }
    const controller = new AbortController();
    setExplorerLoading(true); setExplorerError("");
    Promise.all([loadWalletAssets(address, controller.signal), loadWalletActivity(address, controller.signal)])
      .then(([nextAssets, nextActivity]) => { setWalletAssets(nextAssets); setWalletActivity(nextActivity); })
      .catch((error: unknown) => { if (!controller.signal.aborted) setExplorerError(error instanceof Error ? error.message : "Could not load wallet data."); })
      .finally(() => { if (!controller.signal.aborted) setExplorerLoading(false); });
    return () => controller.abort();
  }, [address, chainId, isConnected, transactionHash, refreshKey]);

  const refreshWalletData = async () => {
    if (!isConnected || !address || chainId !== 11155111) {
      setNotice("Connect a wallet on Sepolia before refreshing wallet data.");
      return;
    }
    setIsRefreshing(true);
    setExplorerError("");
    try {
      await Promise.all([refetchBalance(), Promise.resolve()]);
      setRefreshKey((value) => value + 1);
      setNotice("Refreshing your Sepolia balance, assets and activity.");
    } catch {
      setExplorerError("Wallet refresh failed. Please try again.");
    } finally {
      window.setTimeout(() => setIsRefreshing(false), 700);
    }
  };

  useEffect(() => {
    if (!selectedActivity) {
      setTransactionDetails(null);
      return;
    }
    const controller = new AbortController();
    setDetailsLoading(true);
    loadTransactionDetails(selectedActivity.hash, controller.signal)
      .then(setTransactionDetails)
      .catch(() => { if (!controller.signal.aborted) setTransactionDetails(null); })
      .finally(() => { if (!controller.signal.aborted) setDetailsLoading(false); });
    return () => controller.abort();
  }, [selectedActivity]);

  const openSend = () => {
    setRecipient(""); setSendAmount(""); setReviewing(false);
    setSendValidationError(""); setEstimatedNetworkFee(""); setActionMode("send");
    void refetchBalance();
  };
  const openReceive = () => setActionMode("receive");

  const reviewSend = async () => {
    setSendValidationError("");
    setEstimatedNetworkFee("");
    if (!isConnected || !address || chainId !== 11155111 || !isAddress(recipient) || !amountIsValid) {
      setSendValidationError("Check your wallet connection, Sepolia network, recipient address and amount.");
      return;
    }
    if (recipient.toLowerCase() === address.toLowerCase()) {
      setSendValidationError("This recipient is your own wallet address. Choose a different address to make a transfer.");
      return;
    }
    if (!publicClient) {
      setSendValidationError("Sepolia network client is unavailable. Check your connection and try again.");
      return;
    }
    setIsReviewingSend(true);
    try {
      const fresh = await refetchBalance();
      const freshBalance = fresh.data?.value;
      if (freshBalance === undefined) throw new Error("Could not refresh your wallet balance. Try again.");
      const value = parseEther(sendAmount);
      if (value >= freshBalance) throw new Error("Insufficient ETH. Your balance must also cover the network fee.");
      const [gas, fees] = await Promise.all([
        publicClient.estimateGas({ account: address, to: recipient as `0x${string}`, value }),
        publicClient.estimateFeesPerGas(),
      ]);
      const feePerGas = fees.maxFeePerGas ?? fees.gasPrice;
      if (!feePerGas) throw new Error("The network did not return a usable gas price. No transaction was sent.");
      const estimatedFee = gas * feePerGas;
      setEstimatedNetworkFee(formatEther(estimatedFee) + " ETH");
      if (value + estimatedFee > freshBalance) {
        throw new Error("Insufficient balance for this transfer plus the estimated network fee. Reduce the amount.");
      }
      setReviewing(true);
    } catch (error) {
      setSendValidationError(error instanceof Error ? error.message : "Could not validate this transfer.");
    } finally {
      setIsReviewingSend(false);
    }
  };

  const confirmSend = async () => {
    if (!reviewing || !isConnected || !address || chainId !== 11155111 || !publicClient || !isAddress(recipient) || !amountIsValid) return;
    setSendValidationError("");
    setIsReviewingSend(true);
    try {
      const fresh = await refetchBalance();
      const freshBalance = fresh.data?.value;
      if (freshBalance === undefined) throw new Error("Could not refresh your wallet balance. No transaction was sent.");
      const value = parseEther(sendAmount);
      const [gas, fees] = await Promise.all([
        publicClient.estimateGas({ account: address, to: recipient as `0x${string}`, value }),
        publicClient.estimateFeesPerGas(),
      ]);
      const feePerGas = fees.maxFeePerGas ?? fees.gasPrice;
      if (!feePerGas || value + gas * feePerGas > freshBalance) {
        throw new Error("Your available balance no longer covers the amount and estimated network fee. No transaction was sent.");
      }
      sendTransaction({ to: recipient as `0x${string}`, value });
      setReviewing(false);
    } catch (error) {
      setSendValidationError(error instanceof Error ? error.message : "Transfer validation failed. No transaction was sent.");
    } finally {
      setIsReviewingSend(false);
    }
  };

  const connectWallet = async () => {
    const connector = connectors.find((item) => item.id === "injected") ?? connectors[0];
    if (!connector) {
      setNotice("No browser wallet connector is available. Install MetaMask, refresh this page, and try again.");
      return;
    }
    try {
      await connectAsync({ connector });
      setNotice("Wallet connected. Your account data is loading from Sepolia.");
    } catch (error) {
      const message = error instanceof Error ? error.message : "Wallet connection was not completed.";
      setNotice(message.includes("Provider not found")
        ? "No injected wallet was detected. Install or enable MetaMask, then refresh NovaWallet."
        : message);
    }
  };

  const copyAddress = async () => {
    if (!address) return;
    try {
      await navigator.clipboard.writeText(address);
      setNotice("Wallet address copied to clipboard.");
    } catch {
      setNotice("Clipboard unavailable in this browser.");
    }
  };

  if (!isConnected) {
    return (
      <main className="auth-shell">
        {showSplash ? (
          <section className="splash-screen" aria-label="NovaWallet loading">
            <div className="splash-orbit splash-orbit-one" />
            <div className="splash-orbit splash-orbit-two" />
            <div className="splash-brand-mark"><Zap size={34} fill="currentColor" /></div>
            <div className="splash-wordmark">nova<span>wallet</span></div>
            <p>YOUR WEB3, IN FOCUS</p>
            <div className="splash-loader"><span /></div>
          </section>
        ) : (
          <section className="auth-layout">
            <div className="auth-story">
              <div className="auth-brand"><span className="auth-brand-mark"><Zap size={20} fill="currentColor" /></span><span>nova<span>wallet</span></span></div>
              <div className="auth-story-copy">
                <span className="auth-kicker"><i /> THE NEXT CHAPTER OF YOUR WEB3</span>
                <h1>Your assets.<br /><em>Your control.</em></h1>
                <p>A clearer way to view your wallet, follow your activity and move with confidence.</p>
                <div className="auth-proof"><span><ShieldCheck size={16}/> Non-custodial by design</span><span><Zap size={15}/> Built for Ethereum</span></div>
              </div>
              <span className="auth-legal">CONNECT SECURELY. STAY IN CONTROL.</span>
            </div>
            <div className="auth-panel-wrap">
              <div className="auth-panel">
                <div className="auth-mobile-brand"><span className="auth-brand-mark"><Zap size={18} fill="currentColor" /></span><span>nova<span>wallet</span></span></div>
                <div className="auth-heading">
                  <span className="auth-kicker">WELCOME TO NOVAWALLET</span>
                  <h2>{authMode === "signup" ? "Start with your wallet" : "Welcome back"}</h2>
                  <p>{authMode === "signup" ? "Create your NovaWallet experience by securely connecting a wallet you already own." : "Connect your wallet to securely access your assets and activity."}</p>
                </div>
                <div className="auth-tabs" role="tablist" aria-label="Account access">
                  <button role="tab" aria-selected={authMode === "signup"} className={authMode === "signup" ? "active" : ""} onClick={() => setAuthMode("signup")}>Create account</button>
                  <button role="tab" aria-selected={authMode === "signin"} className={authMode === "signin" ? "active" : ""} onClick={() => setAuthMode("signin")}>Log in</button>
                </div>
                <div className="auth-wallet-icon"><Wallet size={22}/></div>
                <h3>{authMode === "signup" ? "Connect an existing wallet" : "Sign in with your wallet"}</h3>
                <p className="auth-wallet-copy">Your wallet provider handles approval and keeps your private keys on your device. NovaWallet never asks for your recovery phrase.</p>
                <button className="auth-connect-button" onClick={() => void connectWallet()} disabled={isConnecting}>
                  <span className="metamask-mark">M</span>{isConnecting ? "Waiting for wallet…" : "Continue with browser wallet"}<ArrowUpRight size={17}/>
                </button>
                <div className="auth-divider"><span>SECURE WALLET ACCESS</span></div>
                <div className="auth-security-note"><ShieldCheck size={17}/><span><strong>You stay in control</strong>Transactions are reviewed and approved in your connected wallet.</span></div>
                {notice && notice !== "Connect a wallet to view live Sepolia balances and on-chain activity" && <p className="auth-notice" role="status">{notice}</p>}
                <p className="auth-switch">{authMode === "signup" ? "Already have a wallet?" : "New to NovaWallet?"} <button onClick={() => setAuthMode(authMode === "signup" ? "signin" : "signup")}>{authMode === "signup" ? "Log in" : "Create account"}</button></p>
                <p className="auth-network"><span/> Ethereum Sepolia testnet · Demo environment</p>
              </div>
            </div>
          </section>
        )}
      </main>
    );
  }

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="brand"><div className="brand-mark"><Zap size={19} fill="currentColor" /></div><span>nova<span className="brand-light">wallet</span></span><button className="icon-button mobile-close" onClick={() => setMenuOpen(false)} aria-label="Close menu"><X size={18}/></button></div>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="nav-list" aria-label="Main navigation">
          {primaryNav.map(({ label, Icon }) => (
            <button key={label} className={`nav-item ${activeNav === label ? "active" : ""}`} onClick={() => { setActiveNav(label); setMenuOpen(false); }}>
              <Icon size={18}/><span>{label}</span>{label === "Activity" && <span className="nav-count">{walletActivity.length}</span>}
            </button>
          ))}
        </nav>
        <div className="workspace-label tools-label">PREFERENCES</div>
        <nav className="nav-list">
          <button className={`nav-item ${activeNav === "Settings" ? "active" : ""}`} onClick={() => setActiveNav("Settings")}><Settings size={18}/><span>Settings</span></button>
          <button className={`nav-item ${activeNav === "Help center" ? "active" : ""}`} onClick={() => setActiveNav("Help center")}><CircleHelp size={18}/><span>Help center</span></button>
        </nav>
        <div className="sidebar-bottom">
          <div className="security-card"><div className="security-icon"><ShieldCheck size={18}/></div><strong>Your keys, your control</strong><p>NovaWallet never stores your private keys.</p><a href="#security" onClick={(e) => { e.preventDefault(); setNotice("Security first: keys stay in your connected wallet provider."); }}>Learn about security <ExternalLink size={12}/></a></div>
          <button className="profile-row"><div className="avatar">R</div><div className="profile-copy"><strong>Richard's wallet</strong><span>Personal workspace</span></div><MoreHorizontal size={18}/></button>
        </div>
      </aside>

      {menuOpen && <button className="mobile-scrim" onClick={() => setMenuOpen(false)} aria-label="Close navigation"/>}
      <main className="main-area">
        <header className="topbar">
          <div className="topbar-left"><button className="icon-button mobile-menu" onClick={() => setMenuOpen(true)} aria-label="Open menu"><Menu size={20}/></button><div className="breadcrumb">Workspace <span>/</span> <strong>{activeNav}</strong></div></div>
          <div className="topbar-actions"><div className="network-pill"><span className="network-dot"/><span>{networkText}</span><ChevronDown size={14}/></div><button className="icon-button notification" aria-label="Notifications" onClick={() => setNotice("You're all caught up.")}><Bell size={18}/><i/></button><button className="connect-button" onClick={() => isConnected ? disconnect() : void connectWallet()} disabled={isConnecting}><Wallet size={16}/> {isConnecting ? "Connecting…" : isConnected && address ? `${address.slice(0, 6)}…${address.slice(-4)}` : "Connect wallet"}</button></div>
        </header>

        <div className="content-wrap">
          <div className="welcome-row"><div><div className="eyebrow"><Sparkles size={13}/> YOUR WEB3, IN FOCUS</div><h1>Good afternoon, Richard <span>✦</span></h1><p className="subheading">Here's what's happening with your portfolio today.</p></div><button className="date-button">December 14, 2026 <ChevronDown size={14}/></button></div>
          <div className="demo-banner"><span className="demo-pulse"/><span>{isConnected ? `Connected wallet · ${address?.slice(0, 6)}…${address?.slice(-4)} · Live Sepolia data` : notice}</span><button onClick={() => setNotice("Connect MetaMask or another injected browser wallet to load your Sepolia account.")} aria-label="Dismiss notice"><X size={14}/></button></div>

          {selectedActivity && <div className="modal-backdrop" role="presentation" onClick={() => setSelectedActivity(null)}><section className="wallet-modal transaction-modal" role="dialog" aria-modal="true" aria-labelledby="transaction-detail-title" onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => setSelectedActivity(null)} aria-label="Close transaction details"><X size={18}/></button><div className="modal-icon receive"><ArrowDownLeft size={20}/></div><span className="card-label">ON-CHAIN TRANSACTION</span><h2 id="transaction-detail-title">{selectedActivity.title}</h2><p className="modal-copy">{formatActivityDate(selectedActivity.timestamp)} · {selectedActivity.status.toUpperCase()}</p><div className="detail-list"><div className="detail-line"><span>Amount</span><strong>{selectedActivity.amount}</strong></div><div className="detail-line"><span>From</span><code>{selectedActivity.from || "Unavailable"}</code></div><div className="detail-line"><span>To</span><code>{selectedActivity.to || "Contract interaction"}</code></div><div className="detail-line"><span>Network</span><strong>Ethereum Sepolia</strong></div><div className="detail-line"><span>Network fee</span><strong>{detailsLoading ? "Loading…" : transactionDetails?.fee || "Not available"}</strong></div><div className="detail-line"><span>Block</span><strong>{transactionDetails?.blockNumber ?? "—"}</strong></div><div className="detail-line"><span>Method</span><strong>{transactionDetails?.method || selectedActivity.symbol + " transfer"}</strong></div><div className="detail-line"><span>Transaction hash</span><code>{selectedActivity.hash}</code></div></div><a className="modal-primary explorer-primary" href={`${SEPOLIA_EXPLORER}/tx/${selectedActivity.hash}`} target="_blank" rel="noreferrer">View on Sepolia explorer <ExternalLink size={14}/></a></section></div>}

          {actionMode && <div className="modal-backdrop" role="presentation" onClick={() => setActionMode(null)}><section className="wallet-modal" role="dialog" aria-modal="true" aria-labelledby="wallet-modal-title" onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => setActionMode(null)} aria-label="Close dialog"><X size={18}/></button>{actionMode === "receive" ? <><div className="modal-icon receive"><ArrowDownLeft size={20}/></div><span className="card-label">RECEIVE ASSETS</span><h2 id="wallet-modal-title">Your Sepolia address</h2><p className="modal-copy">Share this public address to receive Sepolia test ETH. Only send testnet assets to this address.</p>{isConnected && address ? <><div className="receive-qr" aria-label="QR code for the connected wallet address"><QRCodeSVG value={address} size={176} bgColor="#ffffff" fgColor="#11111b" level="H" includeMargin/></div><p className="qr-address-label">Scan to receive on Ethereum Sepolia</p><div className="address-box"><code>{address}</code><button onClick={copyAddress} aria-label="Copy wallet address"><Copy size={16}/></button></div><button className="modal-primary" onClick={copyAddress}><Copy size={16}/> Copy address</button><p className="qr-caption">Scan this QR code to copy the public receiving address. Only receive Sepolia assets on this testnet.</p></> : <p className="modal-warning">Connect your wallet first to display your receiving address.</p>}</> : <><div className="modal-icon send"><ArrowUpRight size={20}/></div><span className="card-label">{reviewing ? "TRANSACTION REVIEW" : "SEND TEST ETH"}</span><h2 id="wallet-modal-title">{reviewing ? "Review your transfer" : "Send Sepolia ETH"}</h2>{!isConnected ? <p className="modal-warning">Connect your wallet before preparing a transfer.</p> : chainId !== 11155111 ? <><p className="modal-copy">Switch your connected wallet to Sepolia before sending test ETH.</p><button className="modal-primary" onClick={() => switchChain({ chainId: 11155111 })} disabled={isSwitching}>{isSwitching ? "Switching…" : "Switch to Sepolia"}</button></> : transactionHash ? <><p className="modal-copy">{isConfirming ? "Your transaction was submitted and is waiting for network confirmation." : transactionReceipt?.status === "success" ? "Your transfer has been confirmed on Sepolia." : transactionReceipt?.status === "reverted" ? "The transaction was reverted by the network." : "Transaction submitted to your wallet."}</p><div className="address-box"><code>{transactionHash}</code><button onClick={() => { void navigator.clipboard.writeText(transactionHash); setNotice("Transaction hash copied."); }} aria-label="Copy transaction hash"><Copy size={16}/></button></div><a className="explorer-link" href={`${SEPOLIA_EXPLORER}/tx/${transactionHash}`} target="_blank" rel="noreferrer">View on Sepolia explorer <ExternalLink size={14}/></a></> : reviewing ? <><div className="review-line"><span>Network</span><strong>Sepolia testnet</strong></div><div className="review-line"><span>Recipient</span><code>{recipient.slice(0, 10)}…{recipient.slice(-8)}</code></div><div className="review-line"><span>Amount</span><strong>{sendAmount} ETH</strong></div><div className="review-line"><span>Estimated network fee</span><strong>{estimatedNetworkFee || "Not available"}</strong></div><p className="modal-warning">Your wallet will display the final network fee and ask you to approve this transaction.</p>{sendValidationError && <p className="field-error validation-alert" role="alert">{sendValidationError}</p>}<button className="modal-primary" onClick={confirmSend} disabled={isSending || isReviewingSend}>{isReviewingSend ? "Rechecking balance and fee…" : isSending ? "Waiting for wallet…" : "Confirm in wallet"}</button><button className="modal-secondary" onClick={() => setReviewing(false)}>Back to edit</button></> : <><label className="field-label" htmlFor="recipient">Recipient address</label><input id="recipient" className="wallet-field" value={recipient} onChange={(event) => { setRecipient(event.target.value.trim()); setSendValidationError(""); }} placeholder="0x…" autoComplete="off"/><label className="field-label" htmlFor="send-amount">Amount (ETH)</label><input id="send-amount" className="wallet-field" value={sendAmount} onChange={(event) => { setSendAmount(event.target.value); setSendValidationError(""); }} placeholder="0.01" inputMode="decimal"/>{recipient && !isAddress(recipient) && <p className="field-error">Enter a valid Ethereum address.</p>}{sendAmount && !amountIsValid && <p className="field-error">Enter an amount greater than zero with up to 18 decimals.</p>}{amountIsValid && nativeBalance && !hasEnoughBalance && <p className="field-error">Insufficient ETH balance. Available: {formatEther(nativeBalance.value)} ETH, before network fees.</p>}
                  {recipient && address && recipient.toLowerCase() === address.toLowerCase() && <p className="field-error">This is your own wallet address. Enter a different recipient.</p>}
                  <p className="available-balance">Available balance: {balanceLoading ? "Loading…" : nativeBalance ? formatEther(nativeBalance.value) + " ETH" : "Balance unavailable"}</p>
                  {sendValidationError && <p className="field-error validation-alert" role="alert">{sendValidationError}</p>}{sendError && <p className="field-error">{sendError.message.split("\\n")[0]}</p>}<p className="modal-copy">This sends native test ETH only. Your connected wallet controls signing and fees.</p><button className="modal-primary" onClick={reviewSend} disabled={!canReviewSend || isReviewingSend}>{isReviewingSend ? "Checking balance and gas…" : "Review transfer"}</button></>}</>}</section></div>}

          {activeNav === "Overview" && <section className="overview-grid">
            <div className="balance-card">
              <div className="balance-card-top"><span className="card-label">SEPOLIA WALLET BALANCE <span className="info-dot">i</span></span><button className="visibility-button" onClick={() => setBalanceVisible(!balanceVisible)} aria-label="Toggle balance visibility">{balanceVisible ? <Eye size={17}/> : <EyeOff size={17}/>}</button></div>
              <div className="balance-value">{balanceVisible ? balanceText : "••••••••" }<span>{isConnected ? "ETH" : "CONNECT WALLET"}</span></div>
              <div className="balance-change"><span>{isConnected ? "Live on-chain balance" : "No wallet connected"}</span><span>Ethereum Sepolia · Testnet</span></div>
              <div className="chart-empty"><div className="chart-grid"><i/><i/><i/></div><span>{isConnected ? "Historical portfolio chart will appear as balance snapshots are collected." : "Connect your wallet to load on-chain balances."}</span></div>
              <div className="balance-footer"><span>Live network data · No fiat valuation on testnet</span><a href={SEPOLIA_EXPLORER} target="_blank" rel="noreferrer">Sepolia explorer <ExternalLink size={12}/></a></div>
            </div>
            <div className="quick-card"><div className="quick-heading"><div><span className="card-label">QUICK ACTIONS</span><h3>Make a move</h3></div><div className="quick-spark"><Zap size={17}/></div></div><div className="quick-actions"><button onClick={openSend}><span className="action-icon send"><ArrowUpRight size={19}/></span><span><strong>Send</strong><small>Transfer crypto</small></span></button><button onClick={openReceive}><span className="action-icon receive"><ArrowDownLeft size={19}/></span><span><strong>Receive</strong><small>Get crypto</small></span></button><button onClick={() => setNotice("Buy crypto is outside the current testnet MVP.")}><span className="action-icon buy"><Plus size={19}/></span><span><strong>Buy</strong><small>Add funds</small></span></button><button onClick={() => setNotice("Swap is planned for a future release; no swaps are available in this demo.")}><span className="action-icon swap"><CreditCard size={19}/></span><span><strong>Swap</strong><small>Exchange tokens</small></span></button></div><div className="quick-note"><ShieldCheck size={14}/> Every transaction requires your approval.</div></div>
          </section>}

          {(activeNav === "Overview" || activeNav === "My assets") && <section className="section-block"><div className="section-heading"><div><span className="card-label">YOUR PORTFOLIO</span><h2>My assets <span className="asset-count">{String(assets.length).padStart(2, "0")}</span></h2></div><button className="text-button" onClick={() => setActiveNav("My assets")}>View all assets <ArrowUpRight size={15}/></button></div>
            <div className="assets-table"><div className="asset-table-head"><span>ASSET</span><span>PRICE</span><span>24H CHANGE</span><span>YOUR BALANCE</span><span>TYPE</span><span/></div>
              {assets.map((asset) => <div className="asset-row" key={asset.symbol}><div className="asset-name"><div className={`coin-icon ${asset.tone}`}>{asset.mark}</div><div><strong>{asset.name}</strong><small>{asset.symbol}</small></div></div><strong className="asset-price">—</strong><span>{asset.change}</span><strong className="asset-amount">{balanceVisible ? asset.amount : "••••" } <small>{asset.symbol}</small></strong><strong className="asset-value">{balanceVisible ? asset.value : "••••••"}</strong><button className="row-more" aria-label={`More about ${asset.name}`} onClick={() => setNotice(`${asset.name} balance is read from Sepolia. Token price data is not available on this testnet.`)}><MoreHorizontal size={18}/></button></div>)}
            </div><div className="mobile-asset-list">{assets.map((asset) => <div className="mobile-asset" key={asset.symbol}><div className="asset-name"><div className={`coin-icon ${asset.tone}`}>{asset.mark}</div><div><strong>{asset.name}</strong><small>{asset.symbol}</small></div></div><div className="mobile-asset-value"><strong>{balanceVisible ? asset.amount + " " + asset.symbol : "••••••"}</strong><small>Sepolia</small></div></div>)}{!assets.length && <div className="empty-state">{isConnected ? "Switch to Sepolia to view this wallet's assets." : "Connect your wallet to load real token balances."}</div>}</div>
          </section>}

          {(activeNav === "Overview" || activeNav === "Activity") && <section className="section-block activity-block"><div className="section-heading"><div><span className="card-label">ON-CHAIN HISTORY</span><h2>Recent activity</h2></div><div className="activity-actions"><button className="text-button" onClick={refreshWalletData} disabled={isRefreshing}><RefreshCw size={14} className={isRefreshing ? "spin" : ""}/> {isRefreshing ? "Refreshing…" : "Refresh"}</button><button className="text-button" onClick={() => setActiveNav("Activity")}>View activity <ArrowUpRight size={15}/></button></div></div><div className="activity-list">{walletActivity.map((item) => <div className="activity-row" key={item.hash}><div className={`activity-icon ${item.incoming ? "incoming" : "outgoing"}`}>{item.incoming ? <ArrowDownLeft size={17}/> : <ArrowUpRight size={17}/>}</div><div className="activity-title"><strong>{item.title}</strong><small>{item.detail} · {formatActivityDate(item.timestamp)}</small></div><div className="activity-amount"><strong className={item.incoming ? "positive" : ""}>{item.amount}</strong><small>{item.status === "failed" ? "Failed" : item.status === "pending" ? "Pending" : "On-chain"}</small></div><span className={`confirmed ${item.status === "failed" ? "failed" : ""}`}><span/> {item.status === "failed" ? "Failed" : item.status === "pending" ? "Pending" : "Confirmed"}</span><button className="row-more" onClick={() => setSelectedActivity(item)} aria-label="Open transaction details"><Search size={15}/></button></div>)}{!walletActivity.length && <div className="empty-state">{explorerLoading ? "Loading on-chain activity…" : isConnected ? "No transactions found for this address on Sepolia." : "Connect your wallet to load real transaction history."}</div>}</div></section>}
          {activeNav === "Settings" && <section className="section-block page-panel"><div className="section-heading"><div><span className="card-label">PREFERENCES</span><h2>Settings</h2></div></div><div className="settings-grid"><article className="settings-card"><div className="settings-icon"><Wallet size={18}/></div><div><strong>Wallet connection</strong><p>{isConnected && address ? "Connected: " + address.slice(0, 6) + "…" + address.slice(-4) : "No wallet is currently connected."}</p></div><button className="settings-action" onClick={() => isConnected ? disconnect() : void connectWallet()} disabled={isConnecting}>{isConnecting ? "Connecting…" : isConnected ? "Disconnect" : "Connect wallet"}</button></article><article className="settings-card"><div className="settings-icon"><ShieldCheck size={18}/></div><div><strong>Network</strong><p>{networkText}. NovaWallet currently supports Sepolia testnet transactions only.</p></div><button className="settings-action" onClick={() => isConnected && chainId !== 11155111 ? switchChain({chainId:11155111}) : setNotice("Sepolia is the currently supported network.")} disabled={!isConnected || isSwitching}>{isSwitching ? "Switching…" : "Use Sepolia"}</button></article><article className="settings-card"><div className="settings-icon"><Eye size={18}/></div><div><strong>Privacy</strong><p>Balance visibility is controlled locally in this browser session.</p></div><button className="settings-action" onClick={() => setBalanceVisible(!balanceVisible)}>{balanceVisible ? "Hide balances" : "Show balances"}</button></article></div></section>}
          {activeNav === "Help center" && <section className="section-block page-panel"><div className="section-heading"><div><span className="card-label">NOVA WALLET SUPPORT</span><h2>Help center</h2></div></div><div className="help-grid"><article className="help-card"><div className="settings-icon"><Wallet size={18}/></div><h3>Connect a wallet</h3><p>Install MetaMask, unlock it, refresh this page and choose Connect wallet. Approve the connection request in the wallet extension.</p><button className="settings-action" onClick={() => void connectWallet()} disabled={isConnecting}>{isConnecting ? "Connecting…" : "Connect wallet"}</button></article><article className="help-card"><div className="settings-icon"><ShieldCheck size={18}/></div><h3>Switch to Sepolia</h3><p>NovaWallet is currently configured for Ethereum Sepolia testnet. Do not send real ETH or mainnet assets to this test environment.</p><button className="settings-action" onClick={() => isConnected ? switchChain({chainId:11155111}) : setNotice("Connect your wallet first, then switch it to Sepolia.")} disabled={!isConnected || isSwitching}>{isSwitching ? "Switching…" : "Switch network"}</button></article><article className="help-card"><div className="settings-icon"><CircleHelp size={18}/></div><h3>Need test ETH?</h3><p>Use an official Sepolia faucet to request test ETH for gas and transfer testing.</p><a className="settings-action" href="https://sepoliafaucet.com/" target="_blank" rel="noreferrer">Open Sepolia faucet <ExternalLink size={13}/></a></article></div></section>}
          {explorerError && <div className="explorer-error" role="status">{explorerError} Token and activity data may be temporarily unavailable; your wallet balance remains sourced from the connected RPC.</div>}{explorerLoading && <div className="data-refresh">Refreshing live Sepolia wallet data…</div>}<footer className="footer"><span>© 2026 NovaWallet. Built for the decentralized future.</span><div><span><i className="footer-dot"/> All systems operational</span><a href="#security" onClick={(e) => { e.preventDefault(); setNotice("NovaWallet is a non-custodial demo. Always verify transactions in your wallet."); }}>Security first</a></div></footer>
        </div>
      </main>
    </div>
  );
}

export default App;
