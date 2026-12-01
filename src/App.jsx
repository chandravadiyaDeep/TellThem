import { useEffect, useMemo, useState } from "react";
import bank from "./data/questions.json";
import AdminApp from "./AdminApp.jsx";

const STORAGE_KEY = "tellthem-session-v3";
const REFERRAL_KEY = "tellthem-referral-token";
const ORDER_KEY = "tellthem-order-session";
const API_BASE = (import.meta.env.VITE_API_BASE_URL || (import.meta.env.DEV ? "http://localhost:8000" : "")).replace(/\/$/, "");
const COUNTER_ENDPOINT = import.meta.env.VITE_GOATCOUNTER_URL || "";

function VisitCounter() {
  useEffect(() => {
    // Aggregate visit counting only; never send letter content or recipient details.
    if (!COUNTER_ENDPOINT) return;
    const renderCounter = () => {
      if (window.goatcounter?.visit_count && !window.__tellthemVisitCounterRendered) {
        window.__tellthemVisitCounterRendered = true;
        window.goatcounter.visit_count({ append: "#tellthem-visit-count", path: "TOTAL", no_branding: true });
      }
    };
    let script = document.querySelector("script[data-tellthem-counter]");
    if (script) {
      if (window.goatcounter?.visit_count) renderCounter();
      else script.addEventListener("load", renderCounter, { once: true });
      return;
    }
    script = document.createElement("script");
    script.dataset.tellthemCounter = "true";
    script.dataset.goatcounter = COUNTER_ENDPOINT;
    script.src = "https://gc.zgo.at/count.js";
    script.async = true;
    script.addEventListener("load", renderCounter, { once: true });
    document.head.appendChild(script);
  }, []);
  return <div className="footer-counter" aria-label="Total TellThem visits"><span className="footer-counter-label">TOTAL VISITS</span><span id="tellthem-visit-count" className="footer-counter-value">0</span></div>;
}

const recipients = [
  { id: "boyfriend", label: "Boyfriend" },
  { id: "girlfriend", label: "Girlfriend" },
  { id: "partner", label: "Partner" },
  { id: "someone", label: "Someone special" }
];
const templates = [
  { id: "classic", label: "Classic letter", hint: "Elegant and timeless" },
  { id: "romantic", label: "Romantic blush", hint: "Soft, warm and affectionate" },
  { id: "minimal", label: "Minimal", hint: "Clean and simple" }
];

function shuffle(items) {
  // Fisher–Yates shuffle creates a fresh seven-question selection.
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function selectQuestions() {
  return shuffle(bank.questions).slice(0, 7);
}

async function api(path, options = {}) {
  if (!API_BASE) throw new Error("TellThem backend is not configured yet. Please try again later.");
  const response = await fetch(API_BASE + path, {
    ...options,
    headers: { "Content-Type": "application/json", ...(options.headers || {}) }
  });
  const data = response.headers.get("content-type")?.includes("application/json")
    ? await response.json()
    : null;
  if (!response.ok) throw new Error(data?.detail || "Something went wrong. Please try again.");
  return data;
}

function loadRazorpay() {
  return new Promise((resolve) => {
    if (window.Razorpay) return resolve(true);
    const script = document.createElement("script");
    script.src = "https://checkout.razorpay.com/v1/checkout.js";
    script.onload = () => resolve(true);
    script.onerror = () => resolve(false);
    document.body.appendChild(script);
  });
}

function CustomerApp() {
  const [savedSession] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "null"); }
    catch { return null; }
  });
  const [recipient, setRecipient] = useState(savedSession?.recipient || "partner");
  const [recipientName, setRecipientName] = useState(savedSession?.recipientName || "");
  const [template, setTemplate] = useState(savedSession?.template || "classic");
  const [questions, setQuestions] = useState(savedSession?.questions || []);
  const [answers, setAnswers] = useState(savedSession?.answers || {});
  const [step, setStep] = useState(savedSession?.step || 0);
  const [stage, setStage] = useState(savedSession?.questions?.length === 7 ? "questions" : "home");
  const [preview, setPreview] = useState(() => { try { return JSON.parse(sessionStorage.getItem("tellthem-preview") || "null"); } catch { return null; } });
  const [previewToken, setPreviewToken] = useState(() => sessionStorage.getItem("tellthem-preview-token") || "");
  const [referralToken, setReferralToken] = useState(() => localStorage.getItem(REFERRAL_KEY) || "");
  const [order, setOrder] = useState(() => {
    try { return JSON.parse(sessionStorage.getItem(ORDER_KEY) || "null"); }
    catch { return null; }
  });
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [paid, setPaid] = useState(false);

  const current = questions[step];
  const answeredCount = useMemo(
    () => questions.filter((q) => (answers[q.id] || "").trim()).length,
    [questions, answers]
  );

  useEffect(() => {
    // Restore a paid entitlement after a same-tab refresh without trusting local UI state.
    if (!order?.public_order_id || !order?.order_access_token || !API_BASE) return;
    api("/api/v1/orders/" + encodeURIComponent(order.public_order_id) + "/status", {
      headers: { "X-Order-Token": order.order_access_token }
    }).then((status) => {
      if (status?.can_download) {
        setPaid(true);
        setStage("success");
      } else if (status?.order_status) {
        setStage("payment");
      }
    }).catch(() => {});
  }, []);

  useEffect(() => {
    // Resolve a creator referral once when the landing URL contains ?ref=slug.
    const slug = new URLSearchParams(window.location.search).get("ref");
    if (!slug) return;
    let active = true;
    api("/api/v1/referrals/resolve", {
      method: "POST",
      body: JSON.stringify({ referral_slug: slug, browser_token: referralToken || null })
    }).then((result) => {
      if (!active || !result?.eligible) return;
      setReferralToken(result.referral_token);
      localStorage.setItem(REFERRAL_KEY, result.referral_token);
    }).catch(() => {
      // Referral failure must never block a customer from creating a direct order.
    });
    return () => { active = false; };
  }, []);

  function saveSession(next = {}) {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({
      recipient, recipientName, template, questions, answers, step, ...next
    }));
  }

  function startSession() {
    const name = recipientName.trim();
    if (!name) {
      document.getElementById("recipient-name")?.focus();
      return;
    }
    const selected = selectQuestions();
    setQuestions(selected);
    setAnswers({});
    setStep(0);
    setPreview(null);
    setPreviewToken("");
    setStage("questions");
    setMessage("");
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({
      recipient, recipientName: name, template, questions: selected, answers: {}, step: 0
    }));
  }

  function updateAnswer(value) {
    const next = { ...answers, [current.id]: value };
    setAnswers(next);
    saveSession({ answers: next });
  }

  function goToStep(nextStep) {
    setStep(nextStep);
    saveSession({ step: nextStep });
  }

  async function createPreview() {
    setBusy(true);
    setMessage("");
    try {
      const result = await api("/api/v1/letters/preview", {
        method: "POST",
        body: JSON.stringify({
          recipient_type: recipient,
          recipient_name: recipientName.trim(),
          template_id: template,
          question_bank_version: "v1",
          question_ids: questions.map((q) => q.id),
          answers
        })
      });
      setPreview(result.preview);
      setPreviewToken(result.preview_token);
      sessionStorage.setItem("tellthem-preview", JSON.stringify(result.preview));
      sessionStorage.setItem("tellthem-preview-token", result.preview_token);
      setOrder(null);
      sessionStorage.removeItem(ORDER_KEY);
      sessionStorage.removeItem("tellthem-idempotency");
      setStage("preview");
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function nextStep() {
    if (step < 6) goToStep(step + 1);
    else await createPreview();
  }

  async function downloadPaidPdf(activeOrder = order) {
    if (!activeOrder?.public_order_id || !activeOrder?.order_access_token) {
      throw new Error("Your secure download session is unavailable. Please contact support.");
    }
    const response = await fetch(
      API_BASE + "/api/v1/orders/" + encodeURIComponent(activeOrder.public_order_id) + "/pdf",
      { headers: { "X-Order-Token": activeOrder.order_access_token } }
    );
    if (!response.ok) {
      const result = await response.json().catch(() => null);
      throw new Error(result?.detail || "Your PDF is not ready yet. Please retry.");
    }
    const blob = await response.blob();
    const url = URL.createObjectURL(blob);
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "tellthem-personal-letter.pdf";
    document.body.appendChild(anchor);
    anchor.click();
    anchor.remove();
    URL.revokeObjectURL(url);
  }

  async function verifyAndDeliver(result, activeOrder = order) {
    const verified = await api("/api/v1/payments/verify", {
      method: "POST",
      headers: { "X-Order-Token": activeOrder.order_access_token },
      body: JSON.stringify({
        public_order_id: activeOrder.public_order_id,
        razorpay_order_id: result.razorpay_order_id,
        razorpay_payment_id: result.razorpay_payment_id,
        razorpay_signature: result.razorpay_signature
      })
    });
    if (!verified?.verified) {
      setMessage("Payment is still being confirmed. You can check again in a moment.");
      setStage("payment");
      return;
    }
    setPaid(true);
    setStage("success");
    try {
      await downloadPaidPdf(activeOrder);
    } catch (error) {
      setMessage(error.message);
    }
  }

  async function startCheckout() {
    setBusy(true);
    setMessage("");
    try {
      let activeOrder = order;
      if (!activeOrder || activeOrder.preview_token !== previewToken) {
        const idempotencyKey = sessionStorage.getItem("tellthem-idempotency") || crypto.randomUUID();
        sessionStorage.setItem("tellthem-idempotency", idempotencyKey);
        const result = await api("/api/v1/orders", {
          method: "POST",
          headers: { "Idempotency-Key": idempotencyKey },
          body: JSON.stringify({ preview_token: previewToken, referral_token: referralToken || null })
        });
        activeOrder = { ...result, preview_token: previewToken };
        setOrder(activeOrder);
        sessionStorage.setItem(ORDER_KEY, JSON.stringify(activeOrder));
      }
      const loaded = await loadRazorpay();
      if (!loaded) throw new Error("Secure checkout could not load. Check your connection and retry.");
      const checkout = new window.Razorpay({
        key: activeOrder.razorpay_key_id,
        amount: activeOrder.amount,
        currency: activeOrder.currency,
        name: activeOrder.name,
        description: activeOrder.description,
        order_id: activeOrder.razorpay_order_id,
        theme: { color: "#a6535b" },
        handler: async (result) => {
          setBusy(true);
          try { await verifyAndDeliver(result, activeOrder); }
          catch (error) { setMessage(error.message); setStage("payment"); }
          finally { setBusy(false); }
        },
        modal: { ondismiss: () => setMessage("Checkout closed. Your order is still available in this tab; you can retry payment.") }
      });
      checkout.on("payment.failed", () => {
        setMessage("Payment did not complete. No PDF has been unlocked. You can retry checkout.");
      });
      checkout.open();
    } catch (error) {
      setMessage(error.message);
    } finally {
      setBusy(false);
    }
  }

  async function retryDownload() {
    setBusy(true);
    setMessage("");
    try { await downloadPaidPdf(); }
    catch (error) { setMessage(error.message); }
    finally { setBusy(false); }
  }

  function resetAll() {
    sessionStorage.removeItem(STORAGE_KEY);
    sessionStorage.removeItem(ORDER_KEY);
    sessionStorage.removeItem("tellthem-preview");
    sessionStorage.removeItem("tellthem-preview-token");
    sessionStorage.removeItem("tellthem-idempotency");
    setQuestions([]);
    setAnswers({});
    setPreview(null);
    setPreviewToken("");
    setOrder(null);
    setPaid(false);
    setStep(0);
    setStage("home");
    setMessage("");
  }

  return <div className="app-shell">
    <header className="topbar">
      <a className="brand" href="#" onClick={(event) => { event.preventDefault(); resetAll(); }}>
        <span className="brand-mark">t.</span><span>TellThem</span>
      </a>
      <span className="top-note">A little space for honest words</span>
    </header>

    {stage === "home" && <main>
      <section className="hero">
        <div className="eyebrow"><span className="eyebrow-dot"></span> A more meaningful conversation starts here</div>
        <h1>Some things are<br/><em>better said</em> from the heart.</h1>
        <p className="hero-copy">Seven romantic questions about someone special. Your honest thoughts become a personal letter you can keep, download, or share.</p>
        <div className="hero-actions">
          <button className="primary-btn" onClick={() => document.getElementById("create-panel").scrollIntoView({ behavior: "smooth" })}>Create your letter <span>↗</span></button>
          <span className="micro-note">No login · Create for free · ₹10 to unlock the PDF</span>
        </div>
        <div className="hero-art" aria-hidden="true"><div className="orbit orbit-one"></div><div className="orbit orbit-two"></div><div className="paper-card"><span className="paper-stamp">FOR YOU</span><div className="paper-script">Some words<br/>are worth<br/><i>keeping.</i></div><div className="paper-line"></div><div className="paper-sign">with love, always</div></div><span className="floating-heart heart-one">♡</span><span className="floating-heart heart-two">✳</span></div>
      </section>
      <section className="trust-strip">
        <div><strong>07</strong><span>questions per letter</span></div>
        <div><strong>{bank.total}</strong><span>romantic prompts</span></div>
        <div><strong>₹10</strong><span>complete PDF</span></div>
      </section>
      <section className="create-section" id="create-panel">
        <div className="section-heading"><span className="eyebrow">MAKE IT PERSONAL</span><h2>Who are these words for?</h2><p>Tell us their name. Every question will be written around them.</p></div>
        <div className="choice-grid recipient-grid">
          {recipients.map((item) => <button key={item.id} className={recipient === item.id ? "choice-card selected" : "choice-card"} onClick={() => setRecipient(item.id)}><span className="choice-icon">♡</span><span>{item.label}</span><span className="choice-check">{recipient === item.id ? "✓" : "+"}</span></button>)}
        </div>
        <label className="recipient-name-label" htmlFor="recipient-name">Their name</label>
        <input id="recipient-name" className="recipient-name-input" value={recipientName} onChange={(event) => setRecipientName(event.target.value)} placeholder="e.g. Alex" maxLength={40}/>
        <div className="section-heading compact-heading"><span className="eyebrow">YOUR LETTER STYLE</span><h2>Choose a feeling.</h2><p>Your answers stay the same; this changes the look of your PDF.</p></div>
        <div className="template-grid">
          {templates.map((item) => <button key={item.id} className={template === item.id ? "template-card selected" : "template-card"} onClick={() => setTemplate(item.id)}><strong>{item.label}</strong><small>{item.hint}</small></button>)}
        </div>
        <button className="primary-btn start-btn" onClick={startSession}>Start my 7 questions <span>→</span></button>
        <p className="privacy-line">Your answers are sent securely to create a partial preview and are held temporarily for fulfilment. They are not saved in the business database.</p>
      </section>
      <section className="how-section"><div className="section-heading"><span className="eyebrow">A SIMPLE LITTLE RITUAL</span><h2>Notice them. Put it into words.</h2></div><div className="how-grid"><article><span>01</span><h3>Name your person</h3><p>Choose who the letter is for and enter their name.</p></article><article><span>02</span><h3>Think about them</h3><p>Answer seven romantic questions about what makes them special to you.</p></article><article><span>03</span><h3>Give them your words</h3><p>Preview the first part, then unlock your complete PDF for ₹10.</p></article></div></section>
    </main>}

    {stage === "questions" && current && <main className="question-stage">
      <div className="question-top"><button className="text-btn" onClick={() => step > 0 ? goToStep(step - 1) : setStage("home")}>← Back</button><span>THOUGHTS ABOUT {recipientName.toUpperCase()}</span><button className="text-btn" onClick={resetAll}>Exit</button></div>
      <div className="progress-meta"><span>QUESTION {step + 1} OF 7</span><span>{answeredCount} ANSWERED</span></div>
      <div className="progress-track"><div style={{ width: ((step + 1) / 7 * 100) + "%" }}/></div>
      <div className="question-card"><div className="question-category">{current.categoryLabel}</div><div className="question-number">0{step + 1}</div><h1>{current.text.replaceAll("{{name}}", recipientName.trim())}</h1><p>Think about {recipientName}. What would you genuinely say?</p><textarea value={answers[current.id] || ""} onChange={(event) => updateAnswer(event.target.value)} placeholder={`Write what you think about ${recipientName}...`} maxLength={1200} autoFocus/><div className="answer-meta"><span>Skip anything you do not want to answer.</span><span>{(answers[current.id] || "").length}/1200</span></div><div className="question-actions"><button className="secondary-btn" onClick={nextStep} disabled={busy}>{step === 6 ? "Preview letter" : "Skip question"}</button><button className="primary-btn" onClick={nextStep} disabled={busy}>{busy ? "Preparing..." : step === 6 ? "Create my preview" : "Next question"} <span>→</span></button></div></div>
      <div className="step-dots">{questions.map((question, index) => <button key={question.id} aria-label={`Go to question ${index + 1}`} className={index === step ? "active" : (answers[question.id] ? "answered" : "")} onClick={() => goToStep(index)}/>)}</div>
    </main>}

    {stage === "preview" && preview && <main className="preview-stage">
      <div className="preview-head"><span className="eyebrow">YOUR WORDS, YOUR WAY</span><h1>A letter for {recipientName}.</h1><p>This is a partial preview. The complete letter is generated securely after verified payment.</p></div>
      <div className={`letter-sheet letter-${template}`}>
        <div className="letter-brand">TellThem <span>✳</span></div>
        <div className="letter-recipient">For {recipientName}</div>
        {preview.blocks.map((block, index) => <div className="preview-block" key={index}>
          {block.type === "greeting" && <h3>{block.text}</h3>}
          {block.type === "question_answer" && <><p className="preview-question">{block.question}</p><p className="preview-answer">{block.answer}</p></>}
          {block.type === "locked" && <p className="preview-locked">{block.text}</p>}
        </div>)}
        <div className="letter-foot">Made with honesty · TellThem</div>
      </div>
      <div className="paywall-panel"><span className="eyebrow">COMPLETE YOUR LETTER</span><h2>Unlock the full PDF for ₹10</h2><p>One-time payment. Your complete personalised letter, ready to download and share.</p><button className="primary-btn" onClick={startCheckout} disabled={busy}>{busy ? "Preparing secure checkout..." : "Unlock for ₹10"} <span>→</span></button><button className="secondary-btn" onClick={() => { setStage("questions"); goToStep(6); }}>← Edit answers</button></div>
      {message && <p className="notice" role="alert">{message}</p>}
      <button className="text-btn reset-link" onClick={resetAll}>Start a new letter</button>
    </main>}

    {stage === "payment" && <main className="preview-stage info-page">
      <span className="eyebrow">PAYMENT STATUS</span><h1>Let's finish your letter.</h1>
      <p>{message || "Your order is ready. Complete checkout or retry if the payment window was closed."}</p>
      <button className="primary-btn" onClick={startCheckout} disabled={busy}>{busy ? "Please wait..." : "Retry secure checkout · ₹10"}</button>
      <button className="secondary-btn" onClick={() => setStage("preview")}>Back to preview</button>
    </main>}

    {stage === "success" && <main className="preview-stage info-page">
      <span className="eyebrow">PAYMENT VERIFIED</span><h1>Your letter is ready.</h1>
      <p>Your ₹10 payment was verified by the TellThem server. Your PDF is generated only after this verification.</p>
      <button className="primary-btn" onClick={retryDownload} disabled={busy}>{busy ? "Preparing PDF..." : "Download your PDF ↓"}</button>
      {message && <p className="notice" role="alert">{message}</p>}
      <button className="text-btn reset-link" onClick={resetAll}>Create another letter</button>
    </main>}

    {stage === "privacy" && <main className="preview-stage info-page"><button className="text-btn" onClick={() => setStage("home")}>← Back to TellThem</button><span className="eyebrow">YOUR PRIVACY</span><h1>Private by design.</h1><p>TellThem does not require a customer account. When you request a preview, your selected questions, recipient name and answers are sent over HTTPS to the TellThem backend. The backend encrypts this content before storing it in a temporary Redis store with a 24-hour default expiry. It is not written to the financial PostgreSQL tables or sent to analytics. The final PDF is generated in memory only after a verified captured payment.</p><h2>What stays in this browser?</h2><p>Your draft answers remain in sessionStorage for this tab. A referral token may be stored in localStorage for 30-day attribution. Your order access token is held in sessionStorage for secure download retry in the same tab.</p><h2>What should I know?</h2><p>If temporary content expires or browser session data is cleared before fulfilment, you may need to contact support. Do not enter highly sensitive personal information.</p><button className="secondary-btn" onClick={resetAll}>Clear this session</button></main>}

    {stage === "about" && <main className="preview-stage info-page"><button className="text-btn" onClick={() => setStage("home")}>← Back to TellThem</button><span className="eyebrow">ABOUT THE PROJECT</span><h1>For the things that are easier to write.</h1><p>TellThem is a little space to notice someone, answer romantic questions about them, and turn your own words into a personal letter.</p><p>Create for free. Pay ₹10 only when you want to unlock the complete downloadable PDF.</p></main>}

    <footer className="footer"><VisitCounter/><div className="footer-brand">TellThem<span>✳</span></div><p>For the things that are easier to write.</p><div className="footer-links"><a href="#privacy" onClick={(event) => { event.preventDefault(); setStage("privacy"); }}>Privacy</a><a href="#about" onClick={(event) => { event.preventDefault(); setStage("about"); }}>About</a></div><small>© {new Date().getFullYear()} TellThem. Made with care.</small></footer>
  </div>;
}


export default function App() {
  // The admin console is an isolated view; customer routes never receive admin credentials.
  const isAdmin = new URLSearchParams(window.location.search).get("admin") === "1";
  return isAdmin ? <AdminApp /> : <CustomerApp />;
}
