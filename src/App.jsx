import { useEffect, useMemo, useState } from "react";
import { jsPDF } from "jspdf";
import bank from "./data/questions.json";

const STORAGE_KEY = "tellthem-session-v1";
const HISTORY_KEY = "tellthem-recent-combinations-v1";
const COUNTER_ENDPOINT = import.meta.env.VITE_GOATCOUNTER_URL || "";

function VisitCounter() {
  useEffect(() => {
    // GoatCounter counts a visitor's first visit in a session, including quick bounces.
    if (!COUNTER_ENDPOINT) return;

    const renderCounter = () => {
      if (window.goatcounter?.visit_count && !window.__tellthemVisitCounterRendered) {
        window.__tellthemVisitCounterRendered = true;
        window.goatcounter.visit_count({
          append: "#tellthem-visit-count",
          path: "TOTAL",
          no_branding: true
        });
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

  return (
    <div className="footer-counter" aria-label="Total TellThem visits">
      <span className="footer-counter-label">TOTAL VISITS</span>
      <span id="tellthem-visit-count" className="footer-counter-value">0</span>
    </div>
  );
}
const moods = [
  { id:"all", label:"A little bit of everything", hint:"A balanced mix" },
  { id:"romantic", label:"Romantic", hint:"Love, affection and butterflies" },
  { id:"deep", label:"Deep conversations", hint:"Feelings, dreams and values" },
  { id:"fun", label:"Fun & playful", hint:"Unexpected, funny and light" },
  { id:"serious", label:"Relationship talk", hint:"Trust, future and understanding" },
  { id:"cute", label:"Cute & flirty", hint:"Sweet moments and chemistry" },
  { id:"new-relationship", label:"Getting to know each other", hint:"Discover something new" }
];
const recipients = [
  { id:"girlfriend", label:"Girlfriend", pronoun:"her" },
  { id:"boyfriend", label:"Boyfriend", pronoun:"him" },
  { id:"partner", label:"Partner", pronoun:"them" },
  { id:"gay", label:"My boyfriend (I'm a man)", pronoun:"him" },
  { id:"lesbian", label:"My girlfriend (I'm a woman)", pronoun:"her" }
];

function shuffle(items) {
  // Fisher–Yates gives each eligible question a fair chance in the random draw.
  const copy = [...items];
  for (let i = copy.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [copy[i], copy[j]] = [copy[j], copy[i]];
  }
  return copy;
}

function selectQuestions(mood, includeAdult) {
  let pool = bank.questions.filter(q => !q.adultsOnly || includeAdult);
  const categoryMap = {
    romantic:["romantic","love"], deep:["deep","important"],
    fun:["fun","random","juicy"], serious:["serious","important"],
    cute:["cute","flirty"], "new-relationship":["new-relationship","cute","fun"]
  };
  if (mood !== "all") {
    const allowed = categoryMap[mood] || [];
    const preferred = pool.filter(q => allowed.includes(q.category));
    // If the chosen theme is small, safely top it up from the remaining pool.
    pool = preferred.length >= 7 ? preferred : [...preferred, ...pool.filter(q => !allowed.includes(q.category))];
  }
  const recent = JSON.parse(localStorage.getItem(HISTORY_KEY) || "[]");
  const grouped = pool.reduce((groups, question) => {
    (groups[question.category] ||= []).push(question);
    return groups;
  }, {});
  let picked = [];
  for (let attempt = 0; attempt < 8; attempt++) {
    // Round-robin across shuffled categories keeps each seven-question session varied.
    const groups = shuffle(Object.keys(grouped)).map(key => shuffle(grouped[key]));
    const round = [];
    while (round.length < 7) {
      let added = false;
      for (const group of groups) {
        const next = group.pop();
        if (next) { round.push(next); added = true; }
        if (round.length === 7) break;
      }
      if (!added) break;
    }
    picked = round;
    const signature = picked.map(q => q.id).sort().join("|");
    if (!recent.includes(signature)) {
      localStorage.setItem(HISTORY_KEY, JSON.stringify([signature, ...recent].slice(0, 12)));
      break;
    }
  }
  return picked;
}

function makeLetter(recipient, answers, mood) {
  const name = recipient === "partner" ? "you" : recipient === "boyfriend" || recipient === "gay" ? "you" : "you";
  const lines = answers.filter(a => a.answer.trim()).map(a => a.answer.trim());
  const opener = mood === "romantic" ? "There are things I want you to know, and I wanted to put them into words." :
    mood === "serious" ? "I value what we share, and I want us to keep understanding each other." :
    mood === "deep" ? "I have been thinking about the little things that make a connection meaningful." :
    "I wanted to make a little space for the things we don't always get to say.";
  return `Dear ${name},

${opener}

A few of your answers stayed with me:

${lines.map((line, i) => `${i+1}. ${line}`).join("\n\n")}

What matters most to me is that we can keep being honest, curious, and kind with each other. I don't expect a perfect response. I simply wanted to share these thoughts and invite a real conversation.

With care,
Someone who wanted to tell you`;
}

export default function App() {
  const [initialSession] = useState(() => {
    // Restore only this tab's temporary draft after an accidental refresh.
    try { return JSON.parse(sessionStorage.getItem(STORAGE_KEY) || "null"); }
    catch { return null; }
  });
  const [recipient, setRecipient] = useState(initialSession?.recipient || "partner");
  const [mood, setMood] = useState(initialSession?.mood || "all");
  const [adultConfirmed, setAdultConfirmed] = useState(false);
  const [questions, setQuestions] = useState(initialSession?.questions || []);
  const [answers, setAnswers] = useState(initialSession?.answers || {});
  const [step, setStep] = useState(initialSession?.step || 0);
  const [stage, setStage] = useState(initialSession?.questions?.length === 7 ? "questions" : "home");
  const [letter, setLetter] = useState("");
  const [saved, setSaved] = useState(false);

  const current = questions[step];
  const answeredCount = useMemo(() => questions.filter(q => (answers[q.id] || "").trim()).length, [questions, answers]);

  function startSession() {
    const selected = selectQuestions(mood, adultConfirmed);
    setQuestions(selected);
    setAnswers({});
    setStep(0);
    setStage("questions");
    setSaved(false);
    // Session answers are kept in this tab only; no server receives them.
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ recipient, mood, questions:selected, answers:{}, step:0 }));
  }

  function updateAnswer(value) {
    const next = { ...answers, [current.id]: value };
    setAnswers(next);
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ recipient, mood, questions, answers:next, step }));
  }

  function nextStep() {
    if (step < 6) {
      setStep(step + 1);
      sessionStorage.setItem(STORAGE_KEY, JSON.stringify({ recipient, mood, questions, answers, step:step + 1 }));
    } else {
      const answerRows = questions.map(q => ({ question:q.text, answer:answers[q.id] || "" }));
      setLetter(makeLetter(recipient, answerRows, mood));
      setStage("preview");
    }
  }

  function backStep() {
    if (step > 0) setStep(step - 1);
    else setStage("home");
  }

  function downloadPdf() {
    const pdf = new jsPDF({ unit:"mm", format:"a4" });
    pdf.setFillColor(251,248,244);
    pdf.rect(0,0,210,297,"F");
    pdf.setTextColor(40,35,33);
    pdf.setFont("times","bold");
    pdf.setFontSize(24);
    pdf.text("TellThem", 22, 28);
    pdf.setFont("helvetica","normal");
    pdf.setFontSize(10);
    pdf.setTextColor(118,109,104);
    pdf.text("A letter made from the things you wanted to say", 22, 36);
    pdf.setDrawColor(232,222,216);
    pdf.line(22,43,188,43);
    pdf.setTextColor(40,35,33);
    pdf.setFont("times","normal");
    pdf.setFontSize(12);
    const wrapped = pdf.splitTextToSize(letter, 164);
    let y = 58;
    for (const line of wrapped) {
      if (y > 270) { pdf.addPage(); y = 24; }
      pdf.text(line, 22, y);
      y += 6;
    }
    pdf.save("tellthem-letter.pdf");
    setSaved(true);
  }

  async function shareLetter() {
    const pdf = new jsPDF({ unit:"mm", format:"a4" });
    pdf.setFont("times","normal");
    pdf.setFontSize(12);
    const wrapped = pdf.splitTextToSize(letter, 165);
    let y = 25;
    for (const line of wrapped) {
      if (y > 270) { pdf.addPage(); y = 24; }
      pdf.text(line, 22, y);
      y += 6;
    }
    const blob = pdf.output("blob");
    const file = new File([blob], "tellthem-letter.pdf", { type:"application/pdf" });
    if (navigator.canShare?.({ files:[file] })) {
      await navigator.share({ files:[file], title:"A letter from TellThem", text:"Something I wanted to share with you." });
    } else {
      downloadPdf();
    }
  }

  function resetAll() {
    sessionStorage.removeItem(STORAGE_KEY);
    setQuestions([]);
    setAnswers({});
    setLetter("");
    setStep(0);
    setStage("home");
    setSaved(false);
  }

  return (
    <div className="app-shell">
      <header className="topbar">
        <a className="brand" href="#" onClick={e => {e.preventDefault(); resetAll();}}>
          <span className="brand-mark">t.</span><span>TellThem</span>
        </a>
        <span className="top-note">A little space for honest words</span>
      </header>

      {stage === "home" && <main>
        <section className="hero">
          <div className="eyebrow"><span className="eyebrow-dot"></span> A more meaningful conversation starts here</div>
          <h1>Some things are<br/><em>better said</em> from the heart.</h1>
          <p className="hero-copy">Seven thoughtful questions. Your own honest answers. A letter you can keep, download, or share.</p>
          <div className="hero-actions">
            <button className="primary-btn" onClick={() => document.getElementById("create-panel").scrollIntoView({behavior:"smooth"})}>Create your letter <span>↗</span></button>
            <span className="micro-note">No login · No account · No database</span>
          </div>
          <div className="hero-art" aria-hidden="true">
            <div className="orbit orbit-one"></div><div className="orbit orbit-two"></div>
            <div className="paper-card"><span className="paper-stamp">FOR YOU</span><div className="paper-script">Some words<br/>are worth<br/><i>keeping.</i></div><div className="paper-line"></div><div className="paper-sign">with care, always</div></div>
            <span className="floating-heart heart-one">♡</span><span className="floating-heart heart-two">✳</span>
          </div>
        </section>

        <section className="trust-strip">
          <div><strong>07</strong><span>questions per session</span></div>
          <div><strong>498</strong><span>questions in the library</span></div>
          <div><strong>0</strong><span>accounts required</span></div>
        </section>

        <section className="create-section" id="create-panel">
          <div className="section-heading">
            <span className="eyebrow">MAKE IT YOURS</span>
            <h2>Who are these words for?</h2>
            <p>Choose the relationship context. Then choose the kind of conversation you'd like to have.</p>
          </div>
          <div className="choice-grid">
            {recipients.map(r => <button key={r.id} className={recipient===r.id?"choice-card selected":"choice-card"} onClick={() => setRecipient(r.id)}>
              <span className="choice-icon">{r.id==="partner"?"♡":r.id==="gay"||r.id==="lesbian"?"✦":"♥"}</span><span>{r.label}</span><span className="choice-check">{recipient===r.id?"✓":"+"}</span>
            </button>)}
          </div>

          <div className="section-heading compact-heading"><span className="eyebrow">SET THE MOOD</span><h2>What feels right today?</h2></div>
          <div className="mood-grid">
            {moods.map(m => <button key={m.id} className={mood===m.id?"mood-card selected":"mood-card"} onClick={() => setMood(m.id)}>
              <strong>{m.label}</strong><small>{m.hint}</small>
            </button>)}
          </div>

          <div className="adult-option">
            <label><input type="checkbox" checked={adultConfirmed} onChange={e => setAdultConfirmed(e.target.checked)}/> I am 18 or older and want to include intimate questions.</label>
            <small>Optional. Intimate prompts are excluded unless you confirm your age.</small>
          </div>
          <button className="primary-btn start-btn" onClick={startSession}>Start my 7 questions <span>→</span></button>
          <p className="privacy-line">Your answers stay in this browser session. TellThem does not send them to a server.</p>
        </section>

        <section className="how-section">
          <div className="section-heading"><span className="eyebrow">A SIMPLE LITTLE RITUAL</span><h2>From a thought to a letter.</h2></div>
          <div className="how-grid">
            <article><span>01</span><h3>Choose your moment</h3><p>Pick who you're writing for and the mood that feels right.</p></article>
            <article><span>02</span><h3>Answer honestly</h3><p>Get seven questions selected from a larger, changing library.</p></article>
            <article><span>03</span><h3>Make it yours</h3><p>Review your letter, edit it, then download or share it.</p></article>
          </div>
        </section>
      </main>}

      {stage === "questions" && current && <main className="question-stage">
        <div className="question-top"><button className="text-btn" onClick={backStep}>← Back</button><span>YOUR TELLTHEM SESSION</span><button className="text-btn" onClick={resetAll}>Exit</button></div>
        <div className="progress-meta"><span>QUESTION {step+1} OF 7</span><span>{Math.round((step+1)/7*100)}%</span></div>
        <div className="progress-track"><div style={{width:`${(step+1)/7*100}%`}}/></div>
        <div className="question-card">
          <div className="question-category">{current.categoryLabel}</div>
          <div className="question-number">0{step+1}</div>
          <h1>{current.text}</h1>
          <p>Take your time. There isn't a right or wrong answer.</p>
          <textarea value={answers[current.id]||""} onChange={e => updateAnswer(e.target.value)} placeholder="Write what comes naturally..." maxLength={1200} autoFocus />
          <div className="answer-meta"><span>Optional — you can skip any question.</span><span>{(answers[current.id]||"").length}/1200</span></div>
          <div className="question-actions">
            <button className="secondary-btn" onClick={nextStep}>{step===6?"Create my letter":"Skip for now"}</button>
            <button className="primary-btn" onClick={nextStep}>{step===6?"Create my letter":"Next question"} <span>→</span></button>
          </div>
        </div>
        <div className="step-dots">{questions.map((q,i)=><button key={q.id} aria-label={`Go to question ${i+1}`} className={i===step?"active":(answers[q.id]?"answered":"")} onClick={()=>setStep(i)}/>)}</div>
      </main>}

      {stage === "privacy" && <main className="preview-stage info-page">
        <button className="text-btn" onClick={()=>setStage("home")}>← Back to TellThem</button>
        <span className="eyebrow">YOUR PRIVACY</span><h1>Private by design.</h1>
        <p>TellThem does not require an account or store your answers on an application server. Your answers are processed in this browser. We use GoatCounter, when configured, to count aggregate site visits. The counter records visits even when someone leaves immediately; it does not receive the answers you type into TellThem.</p>
        <h2>What stays in this browser?</h2><p>Your selected questions and answers are held in page memory and sessionStorage for the current tab. A small list of recent question-set identifiers is kept in localStorage to reduce repeated combinations. The answer text is not stored in that history.</p>
        <h2>What happens when you share?</h2><p>Nothing is sent until you choose to download or share. If you use the device share sheet, the browser and the destination app handle the file according to their own policies.</p>
        <h2>Important limitations</h2><p>Other people with access to your device or browser session may be able to see information on that device. Browser extensions and operating-system features may also process information. Avoid entering sensitive personal information.</p>
        <button className="secondary-btn" onClick={resetAll}>Clear this session</button>
      </main>}

      {stage === "about" && <main className="preview-stage info-page">
        <button className="text-btn" onClick={()=>setStage("home")}>← Back to TellThem</button>
        <span className="eyebrow">ABOUT THE PROJECT</span><h1>For the things that are easier to write.</h1>
        <p>TellThem is a simple space to reflect, answer thoughtful questions, and turn your own words into a letter you can review and share.</p>
        <p>There are no accounts, no relationship scores, and no promises about how another person will respond. You stay in control of what you write and whether you share it.</p>
      </main>}

      {stage === "preview" && <main className="preview-stage">
        <div className="preview-head"><span className="eyebrow">YOUR WORDS, YOUR WAY</span><h1>A letter from the heart.</h1><p>Read it, make it yours, and share it when you're ready.</p></div>
        <div className="letter-sheet">
          <div className="letter-brand">TellThem <span>✳</span></div>
          <textarea className="letter-editor" value={letter} onChange={e=>setLetter(e.target.value)} aria-label="Edit your letter"/>
          <div className="letter-foot">Made with honesty · TellThem</div>
        </div>
        <div className="preview-actions">
          <button className="secondary-btn" onClick={()=>{setStage("questions");setStep(6);}}>← Edit answers</button>
          <button className="secondary-btn" onClick={downloadPdf}>↓ Download PDF</button>
          <button className="primary-btn" onClick={shareLetter}>Share letter ↗</button>
        </div>
        {saved && <p className="success-note">Your PDF download has started.</p>}
        <button className="text-btn reset-link" onClick={resetAll}>Start a new letter</button>
      </main>}

      <footer className="footer">
        <VisitCounter />
        <div className="footer-brand">TellThem<span>✳</span></div>
        <p>For the things that are easier to write.</p>
        <div className="footer-links"><a href="#privacy" onClick={e=>{e.preventDefault();setStage("privacy");}}>Privacy</a><a href="#about" onClick={e=>{e.preventDefault();setStage("about");}}>About</a></div>
        <small>© {new Date().getFullYear()} TellThem. Made with care.</small>
      </footer>
    </div>
  );
}