import { useState } from "react";
import { useAccount, useBalance, useChainId, useConnect, useDisconnect, useSendTransaction, useWaitForTransactionReceipt, useSwitchChain } from "wagmi";
import { formatEther, isAddress, parseEther } from "viem";
import {
  ArrowDownLeft, ArrowUpRight, Bell, ChevronDown, CircleHelp, Copy,
  CreditCard, ExternalLink, Eye, EyeOff, LayoutDashboard, LogOut,
  Menu, MoreHorizontal, Plus, Search, Settings, ShieldCheck, Sparkles,
  Wallet, X, Zap, type LucideIcon,
} from "lucide-react";

const demoAssets = [
  { symbol: "ETH", name: "Ethereum", amount: "1.2845", value: "$3,842.61", change: "+4.28%", tone: "violet", mark: "Ξ" },
  { symbol: "USDC", name: "USD Coin", amount: "820.00", value: "$820.00", change: "+0.01%", tone: "blue", mark: "$" },
  { symbol: "MATIC", name: "Polygon", amount: "245.80", value: "$186.44", change: "-1.24%", tone: "purple", mark: "⬡" },
];

const primaryNav: { label: string; Icon: LucideIcon }[] = [
  { label: "Overview", Icon: LayoutDashboard },
  { label: "My assets", Icon: Wallet },
  { label: "Activity", Icon: Zap },
];

const activity = [
  { title: "Received ETH", detail: "From 0x84…a921 · Today, 10:42 AM", amount: "+0.245 ETH", value: "+$732.50", incoming: true, icon: ArrowDownLeft },
  { title: "Sent USDC", detail: "To 0x29…f108 · Yesterday", amount: "-120 USDC", value: "-$120.00", incoming: false, icon: ArrowUpRight },
  { title: "Received ETH", detail: "From 0x71…c4d2 · Dec 10, 2026", amount: "+0.08 ETH", value: "+$239.80", incoming: true, icon: ArrowDownLeft },
];

function App() {
  const [balanceVisible, setBalanceVisible] = useState(true);
  const [activeNav, setActiveNav] = useState("Overview");
  const [menuOpen, setMenuOpen] = useState(false);
  const [notice, setNotice] = useState("Demo preview · Connect your wallet to read live Sepolia balance data");
  const [actionMode, setActionMode] = useState<"send" | "receive" | null>(null);
  const [recipient, setRecipient] = useState("");
  const [sendAmount, setSendAmount] = useState("");
  const [reviewing, setReviewing] = useState(false);
  const { address, isConnected } = useAccount();
  const { connect, connectors, isPending: isConnecting } = useConnect();
  const { disconnect } = useDisconnect();
  const { sendTransaction, data: transactionHash, isPending: isSending, error: sendError } = useSendTransaction();
  const { data: transactionReceipt, isLoading: isConfirming } = useWaitForTransactionReceipt({ hash: transactionHash });
  const { switchChain, isPending: isSwitching } = useSwitchChain();
  const chainId = useChainId();
  const { data: nativeBalance, isLoading: balanceLoading } = useBalance({ address });
  const balanceText = isConnected ? (balanceLoading ? "Loading…" : nativeBalance ? Number(formatEther(nativeBalance.value)).toFixed(5) : "0.00000") : "$4,849.05";
  const networkText = chainId === 11155111 ? "Sepolia testnet" : isConnected ? "Unsupported network" : "Sepolia testnet · demo";
  const amountIsValid = /^\\d+(\\.\\d{1,18})?$/.test(sendAmount) && Number(sendAmount) > 0;
  const canReviewSend = isConnected && chainId === 11155111 && isAddress(recipient) && amountIsValid;

  const openSend = () => { setRecipient(""); setSendAmount(""); setReviewing(false); setActionMode("send"); };
  const openReceive = () => setActionMode("receive");
  const confirmSend = () => {
    if (!canReviewSend) return;
    sendTransaction({ to: recipient as `0x${string}`, value: parseEther(sendAmount) });
    setReviewing(false);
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

  return (
    <div className="app-shell">
      <aside className={`sidebar ${menuOpen ? "sidebar-open" : ""}`}>
        <div className="brand"><div className="brand-mark"><Zap size={19} fill="currentColor" /></div><span>nova<span className="brand-light">wallet</span></span><button className="icon-button mobile-close" onClick={() => setMenuOpen(false)} aria-label="Close menu"><X size={18}/></button></div>
        <div className="workspace-label">WORKSPACE</div>
        <nav className="nav-list" aria-label="Main navigation">
          {primaryNav.map(({ label, Icon }) => (
            <button key={label} className={`nav-item ${activeNav === label ? "active" : ""}`} onClick={() => { setActiveNav(label); setMenuOpen(false); }}>
              <Icon size={18}/><span>{label}</span>{label === "Activity" && <span className="nav-count">3</span>}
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
          <div className="topbar-actions"><div className="network-pill"><span className="network-dot"/><span>{networkText}</span><ChevronDown size={14}/></div><button className="icon-button notification" aria-label="Notifications" onClick={() => setNotice("You're all caught up.")}><Bell size={18}/><i/></button><button className="connect-button" onClick={() => isConnected ? disconnect() : connectors[0] && connect({ connector: connectors[0] })} disabled={isConnecting}><Wallet size={16}/> {isConnecting ? "Connecting…" : isConnected && address ? `${address.slice(0, 6)}…${address.slice(-4)}` : "Connect wallet"}</button></div>
        </header>

        <div className="content-wrap">
          <div className="welcome-row"><div><div className="eyebrow"><Sparkles size={13}/> YOUR WEB3, IN FOCUS</div><h1>Good afternoon, Richard <span>✦</span></h1><p className="subheading">Here's what's happening with your portfolio today.</p></div><button className="date-button">December 14, 2026 <ChevronDown size={14}/></button></div>
          <div className="demo-banner"><span className="demo-pulse"/><span>{isConnected ? `Connected wallet · ${address?.slice(0, 6)}…${address?.slice(-4)} · Live native balance; token and activity rows below are sample data.` : notice}</span><button onClick={() => setNotice("Demo preview · Connect your wallet to read live Sepolia balance data")} aria-label="Dismiss notice"><X size={14}/></button></div>

          {actionMode && <div className="modal-backdrop" role="presentation" onClick={() => setActionMode(null)}><section className="wallet-modal" role="dialog" aria-modal="true" aria-labelledby="wallet-modal-title" onClick={(event) => event.stopPropagation()}><button className="modal-close" onClick={() => setActionMode(null)} aria-label="Close dialog"><X size={18}/></button>{actionMode === "receive" ? <><div className="modal-icon receive"><ArrowDownLeft size={20}/></div><span className="card-label">RECEIVE ASSETS</span><h2 id="wallet-modal-title">Your Sepolia address</h2><p className="modal-copy">Share this public address to receive Sepolia test ETH. Only send testnet assets to this address.</p>{isConnected && address ? <><div className="address-box"><code>{address}</code><button onClick={copyAddress} aria-label="Copy wallet address"><Copy size={16}/></button></div><button className="modal-primary" onClick={copyAddress}><Copy size={16}/> Copy address</button></> : <p className="modal-warning">Connect your wallet first to display your receiving address.</p>}</> : <><div className="modal-icon send"><ArrowUpRight size={20}/></div><span className="card-label">{reviewing ? "TRANSACTION REVIEW" : "SEND TEST ETH"}</span><h2 id="wallet-modal-title">{reviewing ? "Review your transfer" : "Send Sepolia ETH"}</h2>{!isConnected ? <p className="modal-warning">Connect your wallet before preparing a transfer.</p> : chainId !== 11155111 ? <><p className="modal-copy">Switch your connected wallet to Sepolia before sending test ETH.</p><button className="modal-primary" onClick={() => switchChain({ chainId: 11155111 })} disabled={isSwitching}>{isSwitching ? "Switching…" : "Switch to Sepolia"}</button></> : transactionHash ? <><p className="modal-copy">{isConfirming ? "Your transaction was submitted and is waiting for network confirmation." : transactionReceipt?.status === "success" ? "Your transfer has been confirmed on Sepolia." : transactionReceipt?.status === "reverted" ? "The transaction was reverted by the network." : "Transaction submitted to your wallet."}</p><div className="address-box"><code>{transactionHash}</code><button onClick={() => { void navigator.clipboard.writeText(transactionHash); setNotice("Transaction hash copied."); }} aria-label="Copy transaction hash"><Copy size={16}/></button></div><a className="explorer-link" href={`https://sepolia.etherscan.io/tx/${transactionHash}`} target="_blank" rel="noreferrer">View on Sepolia Etherscan <ExternalLink size={14}/></a></> : reviewing ? <><div className="review-line"><span>Network</span><strong>Sepolia testnet</strong></div><div className="review-line"><span>Recipient</span><code>{recipient.slice(0, 10)}…{recipient.slice(-8)}</code></div><div className="review-line"><span>Amount</span><strong>{sendAmount} ETH</strong></div><p className="modal-warning">Your wallet will display the final network fee and ask you to approve this transaction.</p><button className="modal-primary" onClick={confirmSend} disabled={isSending}>{isSending ? "Waiting for wallet…" : "Confirm in wallet"}</button><button className="modal-secondary" onClick={() => setReviewing(false)}>Back to edit</button></> : <><label className="field-label" htmlFor="recipient">Recipient address</label><input id="recipient" className="wallet-field" value={recipient} onChange={(event) => setRecipient(event.target.value.trim())} placeholder="0x…" autoComplete="off"/><label className="field-label" htmlFor="send-amount">Amount (ETH)</label><input id="send-amount" className="wallet-field" value={sendAmount} onChange={(event) => setSendAmount(event.target.value)} placeholder="0.01" inputMode="decimal"/>{recipient && !isAddress(recipient) && <p className="field-error">Enter a valid Ethereum address.</p>}{sendAmount && !amountIsValid && <p className="field-error">Enter an amount greater than zero with up to 18 decimals.</p>}{sendError && <p className="field-error">{sendError.message.split("\\n")[0]}</p>}<p className="modal-copy">This sends native test ETH only. Your connected wallet controls signing and fees.</p><button className="modal-primary" onClick={() => setReviewing(true)} disabled={!canReviewSend}>Review transfer</button></>}</>}</section></div>}

          <section className="overview-grid">
            <div className="balance-card">
              <div className="balance-card-top"><span className="card-label">TOTAL PORTFOLIO VALUE <span className="info-dot">i</span></span><button className="visibility-button" onClick={() => setBalanceVisible(!balanceVisible)} aria-label="Toggle balance visibility">{balanceVisible ? <Eye size={17}/> : <EyeOff size={17}/>}</button></div>
              <div className="balance-value">{balanceVisible ? balanceText : "••••••••" }<span>{isConnected ? "ETH" : "USD · SAMPLE"}</span></div>
              <div className="balance-change"><span className="change-positive">↗ 3.42%</span><span>+$160.24 this week</span></div>
              <div className="chart-wrap"><div className="chart-grid"><i/><i/><i/></div><svg viewBox="0 0 720 130" preserveAspectRatio="none" role="img" aria-label="Illustrative portfolio trend chart"><defs><linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#9b82ff" stopOpacity=".28"/><stop offset="100%" stopColor="#9b82ff" stopOpacity="0"/></linearGradient></defs><path d="M0 100 C35 96 42 80 75 86 S125 75 150 83 S195 56 225 68 S270 49 300 62 S340 36 370 50 S415 40 445 54 S485 25 520 39 S555 22 585 34 S630 13 660 25 S690 11 720 8 L720 130 L0 130Z" fill="url(#chartFill)"/><path d="M0 100 C35 96 42 80 75 86 S125 75 150 83 S195 56 225 68 S270 49 300 62 S340 36 370 50 S415 40 445 54 S485 25 520 39 S555 22 585 34 S630 13 660 25 S690 11 720 8" fill="none" stroke="#a58cff" strokeWidth="2.5" vectorEffect="non-scaling-stroke"/></svg></div>
              <div className="chart-labels"><span>Mon</span><span>Tue</span><span>Wed</span><span>Thu</span><span>Fri</span><span>Sat</span><span>Sun</span></div>
              <div className="balance-footer"><span>Portfolio performance</span><div className="period-tabs"><button>1D</button><button>1W</button><button className="selected">1M</button><button>1Y</button><button>ALL</button></div></div>
            </div>
            <div className="quick-card"><div className="quick-heading"><div><span className="card-label">QUICK ACTIONS</span><h3>Make a move</h3></div><div className="quick-spark"><Zap size={17}/></div></div><div className="quick-actions"><button onClick={openSend}><span className="action-icon send"><ArrowUpRight size={19}/></span><span><strong>Send</strong><small>Transfer crypto</small></span></button><button onClick={openReceive}><span className="action-icon receive"><ArrowDownLeft size={19}/></span><span><strong>Receive</strong><small>Get crypto</small></span></button><button onClick={() => setNotice("Buy crypto is outside the current testnet MVP.")}><span className="action-icon buy"><Plus size={19}/></span><span><strong>Buy</strong><small>Add funds</small></span></button><button onClick={() => setNotice("Swap is planned for a future release; no swaps are available in this demo.")}><span className="action-icon swap"><CreditCard size={19}/></span><span><strong>Swap</strong><small>Exchange tokens</small></span></button></div><div className="quick-note"><ShieldCheck size={14}/> Every transaction requires your approval.</div></div>
          </section>

          <section className="section-block"><div className="section-heading"><div><span className="card-label">YOUR PORTFOLIO</span><h2>My assets <span className="asset-count">03</span></h2></div><button className="text-button" onClick={() => setActiveNav("My assets")}>View all assets <ArrowUpRight size={15}/></button></div>
            <div className="assets-table"><div className="asset-table-head"><span>ASSET</span><span>PRICE</span><span>24H CHANGE</span><span>YOUR BALANCE</span><span>VALUE</span><span/></div>
              {demoAssets.map((asset) => <div className="asset-row" key={asset.symbol}><div className="asset-name"><div className={`coin-icon ${asset.tone}`}>{asset.mark}</div><div><strong>{asset.name}</strong><small>{asset.symbol}</small></div></div><strong className="asset-price">{asset.symbol === "ETH" ? "$2,992.50" : asset.symbol === "USDC" ? "$1.00" : "$0.76"}</strong><span className={asset.change.startsWith("+") ? "positive" : "negative"}>{asset.change}</span><strong className="asset-amount">{balanceVisible ? asset.amount : "••••" } <small>{asset.symbol}</small></strong><strong className="asset-value">{balanceVisible ? asset.value : "••••••"}</strong><button className="row-more" aria-label={`More about ${asset.name}`} onClick={() => setNotice(`${asset.name} details are illustrative until a wallet is connected.`)}><MoreHorizontal size={18}/></button></div>)}
            </div><div className="mobile-asset-list">{demoAssets.map((asset) => <div className="mobile-asset" key={asset.symbol}><div className="asset-name"><div className={`coin-icon ${asset.tone}`}>{asset.mark}</div><div><strong>{asset.name}</strong><small>{asset.symbol}</small></div></div><div className="mobile-asset-value"><strong>{balanceVisible ? asset.value : "••••••"}</strong><small>{asset.change}</small></div></div>)}</div>
          </section>

          <section className="section-block activity-block"><div className="section-heading"><div><span className="card-label">LATEST MOVEMENT</span><h2>Recent activity</h2></div><button className="text-button" onClick={() => setActiveNav("Activity")}>View activity <ArrowUpRight size={15}/></button></div><div className="activity-list">{activity.map((item, index) => <div className="activity-row" key={index}><div className={`activity-icon ${item.incoming ? "incoming" : "outgoing"}`}><item.icon size={17}/></div><div className="activity-title"><strong>{item.title}</strong><small>{item.detail}</small></div><div className="activity-amount"><strong className={item.incoming ? "positive" : ""}>{item.amount}</strong><small>{item.value}</small></div><span className="confirmed"><span/> Confirmed</span><button className="row-more" aria-label="Activity details" onClick={() => setNotice("Sample activity only — connect a wallet for your real transaction history.")}><ExternalLink size={15}/></button></div>)}</div></section>
          <footer className="footer"><span>© 2026 NovaWallet. Built for the decentralized future.</span><div><span><i className="footer-dot"/> All systems operational</span><a href="#security" onClick={(e) => { e.preventDefault(); setNotice("NovaWallet is a non-custodial demo. Always verify transactions in your wallet."); }}>Security first</a></div></footer>
        </div>
      </main>
    </div>
  );
}

export default App;
