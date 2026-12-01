import { useEffect, useState } from "react";

const API_BASE = (import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? "http://localhost:8000" : "")).replace(/\/$/, "");
const SUPABASE_URL = (import.meta.env.VITE_SUPABASE_URL || "").replace(/\/$/, "");
const SUPABASE_KEY = import.meta.env.VITE_SUPABASE_PUBLISHABLE_KEY || "";

async function adminRequest(path, token, options = {}) {
  if (!API_BASE) throw new Error("Backend URL is not configured.");
  const response = await fetch(API_BASE + path, {
    ...options,
    headers: {
      "Content-Type": "application/json",
      Authorization: "Bearer " + token,
      ...(options.headers || {})
    }
  });
  const data = await response.json().catch(() => null);
  if (!response.ok) throw new Error(data?.detail || "Admin request failed.");
  return data;
}

export default function AdminApp() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [token, setToken] = useState("");
  const [tab, setTab] = useState("overview");
  const [data, setData] = useState({});
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [notice, setNotice] = useState("");
  const [affiliate, setAffiliate] = useState({ display_name: "", contact_email: "", referral_slug: "" });
  const [payout, setPayout] = useState({ affiliate_id: "", period_start: "", period_end: "" });
  const [payoutPreview, setPayoutPreview] = useState(null);
  const [transferRef, setTransferRef] = useState("");

  async function signIn(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      if (!SUPABASE_URL || !SUPABASE_KEY) throw new Error("Supabase public Auth configuration is not set in the frontend environment.");
      const response = await fetch(SUPABASE_URL + "/auth/v1/token?grant_type=password", {
        method: "POST",
        headers: { "Content-Type": "application/json", apikey: SUPABASE_KEY },
        body: JSON.stringify({ email, password })
      });
      const result = await response.json().catch(() => null);
      if (!response.ok || !result?.access_token) throw new Error("Sign-in failed. Check your owner-admin credentials.");
      setToken(result.access_token);
      setPassword("");
      setNotice("Signed in. Admin permissions are checked again by the backend on every request.");
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function loadTab(selected = tab) {
    if (!token) return;
    setBusy(true);
    setError("");
    try {
      const paths = {
        overview: "/api/v1/admin/overview",
        affiliates: "/api/v1/admin/affiliates",
        orders: "/api/v1/admin/orders",
        commissions: "/api/v1/admin/commissions",
        payouts: "/api/v1/admin/payouts"
      };
      const result = await adminRequest(paths[selected], token);
      setData((current) => ({ ...current, [selected]: result }));
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    if (token) loadTab(tab);
  }, [token, tab]);

  async function mutate(path, method, body, success) {
    setBusy(true);
    setError("");
    setNotice("");
    try {
      await adminRequest(path, token, { method, body: JSON.stringify(body) });
      setNotice(success);
      await loadTab(tab);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function createAffiliate(event) {
    event.preventDefault();
    await mutate("/api/v1/admin/affiliates", "POST", affiliate, "Affiliate record created as pending.");
    setAffiliate({ display_name: "", contact_email: "", referral_slug: "" });
    await loadTab("affiliates");
  }

  async function setAffiliateStatus(id, status) {
    await mutate("/api/v1/admin/affiliates/" + id + "/status", "PATCH", { status, reason: "Owner admin action" }, "Affiliate status updated.");
    await loadTab("affiliates");
  }

  async function commissionAction(id, action) {
    const reason = action === "reverse" ? window.prompt("Reason for reversing this commission (required):") : "Owner admin approval";
    if (action === "reverse" && !reason) return;
    await mutate("/api/v1/admin/commissions/" + id + "/" + action, "POST", { reason }, action === "approve" ? "Commission approved." : "Commission reversed.");
    await loadTab("commissions");
  }

  async function previewPayout(event) {
    event.preventDefault();
    setBusy(true);
    setError("");
    try {
      const result = await adminRequest("/api/v1/admin/payouts/preview", token, {
        method: "POST", body: JSON.stringify(payout)
      });
      setPayoutPreview(result);
    } catch (err) {
      setError(err.message);
    } finally {
      setBusy(false);
    }
  }

  async function createPayout() {
    await mutate("/api/v1/admin/payouts", "POST", payout, "Manual payout batch reserved. Transfer funds outside TellThem, then record the reference.");
    setPayoutPreview(null);
    await loadTab("payouts");
  }

  async function cancelPayout(id) {
    const reason = window.prompt("Why is this payout being cancelled?", "Bank transfer not completed");
    if (!reason) return;
    await mutate("/api/v1/admin/payouts/" + id + "/cancel", "POST", { reason }, "Payout allocation released.");
    await loadTab("payouts");
  }

  async function markPaid(id) {
    const evidence = transferRef.trim();
    if (evidence.length < 4) {
      setError("Enter the bank/transfer reference after completing the manual transfer.");
      return;
    }
    await mutate("/api/v1/admin/payouts/" + id + "/mark-paid", "POST", { provider_reference: evidence }, "Payout marked paid with transfer evidence.");
    setTransferRef("");
    await loadTab("payouts");
  }

  function logout() {
    setToken("");
    setData({});
    setPayoutPreview(null);
    setNotice("");
    setError("");
  }

  const money = (paise) => "₹" + (Number(paise || 0) / 100).toFixed(2);
  const tabs = ["overview", "affiliates", "orders", "commissions", "payouts"];

  if (!token) return <main className="admin-shell">
    <header className="admin-header"><a href="/" className="brand"><span className="brand-mark">t.</span><span>TellThem</span></a><span className="eyebrow">OWNER ADMIN</span></header>
    <section className="admin-login">
      <span className="eyebrow">RESTRICTED AREA</span>
      <h1>Admin sign in</h1>
      <p>Use the owner-admin account created in Supabase Authentication. Public customer sign-up is not part of TellThem V1.</p>
      <form onSubmit={signIn}>
        <label>Email</label><input type="email" value={email} onChange={(e) => setEmail(e.target.value)} required autoComplete="username"/>
        <label>Password</label><input type="password" value={password} onChange={(e) => setPassword(e.target.value)} required autoComplete="current-password"/>
        <button className="primary-btn" disabled={busy}>{busy ? "Signing in..." : "Sign in securely"}</button>
      </form>
      {(!SUPABASE_URL || !SUPABASE_KEY) && <p className="notice">Frontend Supabase Auth URL and publishable key are not configured yet.</p>}
      {error && <p className="notice" role="alert">{error}</p>}
      <a href="/" className="text-btn">← Back to customer website</a>
    </section>
  </main>;

  return <main className="admin-shell">
    <header className="admin-header"><a href="/" className="brand"><span className="brand-mark">t.</span><span>TellThem</span></a><div><span className="eyebrow">OWNER ADMIN</span><button className="secondary-btn" onClick={logout}>Sign out</button></div></header>
    <section className="admin-content">
      <div className="admin-title"><div><span className="eyebrow">OPERATIONS CONSOLE</span><h1>TellThem dashboard</h1><p>Financial records and affiliate operations. Customer answers and PDF content are intentionally not shown here.</p></div><button className="secondary-btn" onClick={() => loadTab(tab)} disabled={busy}>Refresh</button></div>
      <nav className="admin-tabs">{tabs.map((item) => <button key={item} className={tab === item ? "active" : ""} onClick={() => setTab(item)}>{item}</button>)}</nav>
      {notice && <p className="admin-notice">{notice}</p>}
      {error && <p className="notice" role="alert">{error}</p>}
      {busy && <p className="admin-muted">Working…</p>}

      {tab === "overview" && data.overview && <div className="admin-metrics">
        <article><span>Total orders</span><strong>{data.overview.orders}</strong></article>
        <article><span>Paid orders</span><strong>{data.overview.paid_orders}</strong></article>
        <article><span>Affiliates</span><strong>{data.overview.affiliates}</strong></article>
        <article><span>Outstanding commission</span><strong>{money(data.overview.outstanding_commission_paise)}</strong></article>
      </div>}

      {tab === "affiliates" && <div className="admin-panel">
        <h2>Create affiliate</h2>
        <form className="admin-form" onSubmit={createAffiliate}>
          <input placeholder="Display name" value={affiliate.display_name} onChange={(e) => setAffiliate({ ...affiliate, display_name: e.target.value })} required/>
          <input type="email" placeholder="Contact email" value={affiliate.contact_email} onChange={(e) => setAffiliate({ ...affiliate, contact_email: e.target.value })} required/>
          <input placeholder="Referral slug (lowercase)" value={affiliate.referral_slug} onChange={(e) => setAffiliate({ ...affiliate, referral_slug: e.target.value.toLowerCase() })} required/>
          <button className="primary-btn" disabled={busy}>Add affiliate</button>
        </form>
        <h2>Affiliate list</h2>
        <div className="admin-table-wrap"><table><thead><tr><th>Name</th><th>Slug</th><th>Email</th><th>Status</th><th>Action</th></tr></thead><tbody>
          {(data.affiliates || []).map((item) => <tr key={item.id}><td>{item.display_name}</td><td>{item.referral_slug}</td><td>{item.contact_email}</td><td>{item.status}</td><td>{item.status === "active" ? <button onClick={() => setAffiliateStatus(item.id, "paused")}>Pause</button> : <button onClick={() => setAffiliateStatus(item.id, "active")}>Activate</button>}</td></tr>)}
        </tbody></table></div>
      </div>}

      {tab === "orders" && <div className="admin-panel"><h2>Recent orders</h2><div className="admin-table-wrap"><table><thead><tr><th>Order</th><th>Amount</th><th>Payment</th><th>Order status</th><th>Created</th></tr></thead><tbody>
        {(data.orders || []).map((item) => <tr key={item.public_id}><td>{item.public_id}</td><td>{money(item.amount_paise)}</td><td>{item.payment_status || "—"}</td><td>{item.status}</td><td>{new Date(item.created_at).toLocaleString()}</td></tr>)}
      </tbody></table></div></div>}

      {tab === "commissions" && <div className="admin-panel"><h2>Creator commissions</h2><div className="admin-table-wrap"><table><thead><tr><th>Order</th><th>Creator</th><th>Gross</th><th>Commission</th><th>Status</th><th>Action</th></tr></thead><tbody>
        {(data.commissions || []).map((item) => <tr key={item.id}><td>{item.public_id}</td><td>{item.affiliate_name}</td><td>{money(item.gross_amount_paise)}</td><td>{money(item.commission_amount_paise)}</td><td>{item.status}</td><td>{item.status === "pending" ? <button onClick={() => commissionAction(item.id, "approve")}>Approve</button> : item.status === "approved" ? <button onClick={() => commissionAction(item.id, "reverse")}>Reverse</button> : "—"}</td></tr>)}
      </tbody></table></div></div>}

      {tab === "payouts" && <div className="admin-panel">
        <h2>Prepare manual creator payout</h2>
        <form className="admin-form" onSubmit={previewPayout}>
          <input placeholder="Affiliate UUID" value={payout.affiliate_id} onChange={(e) => setPayout({ ...payout, affiliate_id: e.target.value })} required/>
          <label>Period start<input type="date" value={payout.period_start} onChange={(e) => setPayout({ ...payout, period_start: e.target.value })} required/></label>
          <label>Period end<input type="date" value={payout.period_end} onChange={(e) => setPayout({ ...payout, period_end: e.target.value })} required/></label>
          <button className="secondary-btn" disabled={busy}>Preview payout</button>
        </form>
        {payoutPreview && <div className="payout-preview"><p>{payoutPreview.commission_count} commissions · {money(payoutPreview.amount_paise)}</p><button className="primary-btn" onClick={createPayout} disabled={busy || !payoutPreview.amount_paise}>Reserve payout batch</button></div>}
        <h2>Payout batches</h2>
        <div className="admin-table-wrap"><table><thead><tr><th>Reference</th><th>Creator</th><th>Amount</th><th>Status</th><th>Transfer reference</th><th>Action</th></tr></thead><tbody>
          {(data.payouts || []).map((item) => <tr key={item.id}><td>{item.payout_reference}</td><td>{item.affiliate_name}</td><td>{money(item.amount_paise)}</td><td>{item.status}</td><td>{item.provider_reference || "—"}</td><td>{item.status !== "paid" && item.status !== "cancelled" && <><button onClick={() => markPaid(item.id)}>Mark paid</button><button onClick={() => cancelPayout(item.id)}>Cancel</button></>}</td></tr>)}
        </tbody></table></div>
        <label>Bank/transfer reference after payment<input value={transferRef} onChange={(e) => setTransferRef(e.target.value)} placeholder="Enter transfer reference"/></label>
        <p className="admin-muted">TellThem does not transfer money. Complete the bank transfer manually, then record its evidence here.</p>
      </div>}
    </section>
  </main>;
}
