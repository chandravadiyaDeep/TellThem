import { useEffect, useMemo, useState } from "react";
import { jsPDF } from "jspdf";
import bank from "./data/questions.json";

const STORAGE_KEY = "tellthem-session-v2";
const HISTORY_KEY = "tellthem-recent-combinations-v2";
const COUNTER_ENDPOINT = import.meta.env.VITE_GOATCOUNTER_URL || "";

function VisitCounter() {
  useEffect(() => {
    // Load the shared GoatCounter script only when the site endpoint is configured.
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
  { id:"boyfriend", label:"Boyfriend" },
  { id:"girlfriend", label:"Girlfriend" },
  { id:"partner", label:"Partner" },
  { id:"someone", label:"Someone special" }
];
const templates = [
  { id:"classic", label:"Classic letter", hint:"Elegant and timeless" },
  { id:"romantic", label:"Romantic blush", hint:"Soft, warm and affectionate" },
  { id:"minimal", label:"Minimal", hint:"Clean and simple" }
];

function shuffle(items) {
  // Fisher–Yates shuffle gives every question an equal chance in the draw.
  const copy = [...items];
  for (let i=copy.length-1;i>0;i--) {
    const j=Math.floor(Math.random()*(i+1));
    [copy[i],copy[j]]=[copy[j],copy[i]];
  }
  return copy;
}

function selectQuestions() {
  const recent=JSON.parse(localStorage.getItem(HISTORY_KEY)||"[]");
  let selected=[];
  for(let attempt=0;attempt<12;attempt++) {
    selected=shuffle(bank.questions).slice(0,7);
    const signature=selected.map(q=>q.id).sort().join("|");
    if(!recent.includes(signature)) {
      localStorage.setItem(HISTORY_KEY,JSON.stringify([signature,...recent].slice(0,15)));
      break;
    }
  }
  return selected;
}

function personalize(question,name) {
  return question.replaceAll("{{name}}",name.trim());
}

function buildLetter(name,recipient,questions,answers) {
  const completed=questions.map((q,index)=>({question:personalize(q.text,name),answer:(answers[q.id]||"").trim(),index}))
    .filter(item=>item.answer);
  const lines=[
    `Dear ${name},`,
    "",
    "I wanted to put a few things into words, especially the little things about you that make you so special to me.",
    "",
    completed.length ? "Here are some thoughts I hope you keep close:" : "I may not have all the right words, but I wanted you to know that you matter to me.",
    ""
  ];
  completed.forEach((item,i)=>{
    lines.push(`${i+1}. ${item.question}`);
    lines.push(item.answer);
    lines.push("");
  });
  lines.push("I hope this reminds you how deeply appreciated you are. Thank you for being exactly who you are, and for all the little moments that become special simply because they are shared with you.");
  lines.push("");
  lines.push("With love,");
  lines.push("Someone who cares about you");
  return lines.join("\n");
}

function makePdf(letter,name,template) {
  const pdf=new jsPDF({unit:"mm",format:"a4"});
  const styles={
    classic:{bg:[255,253,250],accent:[139,75,78],ink:[47,39,37],muted:[133,119,111]},
    romantic:{bg:[253,243,243],accent:[174,83,103],ink:[62,42,48],muted:[145,111,118]},
    minimal:{bg:[255,255,255],accent:[73,91,91],ink:[38,45,45],muted:[120,130,130]}
  };
  const s=styles[template]||styles.classic;
  const pageW=210,pageH=297,left=22,right=188;
  const addBackground=()=>{
    pdf.setFillColor(...s.bg);pdf.rect(0,0,pageW,pageH,"F");
    pdf.setDrawColor(...s.accent);pdf.setLineWidth(.35);pdf.line(left,22,right,22);
    pdf.setFont("times","bold");pdf.setFontSize(22);pdf.setTextColor(...s.accent);pdf.text("TellThem",left,16);
  };
  addBackground();
  pdf.setFont("times","italic");pdf.setFontSize(12);pdf.setTextColor(...s.muted);pdf.text("A few things I wanted you to know",left,34);
  pdf.setFont("times","bold");pdf.setFontSize(18);pdf.setTextColor(...s.ink);pdf.text(`For ${name}`,left,48);
  pdf.setDrawColor(...s.accent);pdf.setLineWidth(.2);pdf.line(left,55,right,55);
  pdf.setFont("times","normal");pdf.setFontSize(11);pdf.setTextColor(...s.ink);
  const wrapped=pdf.splitTextToSize(letter,166);
  let y=68;
  for(const line of wrapped){
    if(y>275){pdf.addPage();addBackground();y=35;}
    pdf.text(line,left,y);y+=6;
  }
  const pages=pdf.getNumberOfPages();
  for(let p=1;p<=pages;p++){
    pdf.setPage(p);pdf.setFont("helvetica","normal");pdf.setFontSize(8);pdf.setTextColor(...s.muted);
    pdf.text("Made with care · TellThem",left,287);
    pdf.text(`${p} / ${pages}`,right,287,{align:"right"});
  }
  return pdf;
}

export default function App() {
  const [initialSession]=useState(()=>{
    try{return JSON.parse(sessionStorage.getItem(STORAGE_KEY)||"null");}
    catch{return null;}
  });
  const [recipient,setRecipient]=useState(initialSession?.recipient||"partner");
  const [recipientName,setRecipientName]=useState(initialSession?.recipientName||"");
  const [template,setTemplate]=useState(initialSession?.template||"classic");
  const [questions,setQuestions]=useState(initialSession?.questions||[]);
  const [answers,setAnswers]=useState(initialSession?.answers||{});
  const [step,setStep]=useState(initialSession?.step||0);
  const [stage,setStage]=useState(initialSession?.questions?.length===7?"questions":"home");
  const [letter,setLetter]=useState("");
  const [saved,setSaved]=useState(false);

  const current=questions[step];
  const answeredCount=useMemo(()=>questions.filter(q=>(answers[q.id]||"").trim()).length,[questions,answers]);

  function saveSession(next={}) {
    sessionStorage.setItem(STORAGE_KEY,JSON.stringify({
      recipient,recipientName,template,questions,answers,step,...next
    }));
  }
  function startSession() {
    const name=recipientName.trim();
    if(!name){document.getElementById("recipient-name")?.focus();return;}
    const selected=selectQuestions();
    setQuestions(selected);setAnswers({});setStep(0);setStage("questions");setSaved(false);
    sessionStorage.setItem(STORAGE_KEY,JSON.stringify({recipient,recipientName:name,template,questions:selected,answers:{},step:0}));
  }
  function updateAnswer(value) {
    const next={...answers,[current.id]:value};setAnswers(next);
    saveSession({answers:next});
  }
  function goToStep(nextStep) {
    setStep(nextStep);saveSession({step:nextStep});
  }
  function nextStep() {
    if(step<6)goToStep(step+1);
    else {
      setLetter(buildLetter(recipientName,recipient,questions,answers));
      setStage("preview");
    }
  }
  function downloadPdf() {
    const pdf=makePdf(letter,recipientName.trim(),template);
    pdf.save(`tellthem-for-${recipientName.trim().replace(/[^a-z0-9]+/gi,"-").toLowerCase()}.pdf`);
    setSaved(true);
  }
  async function shareLetter() {
    const pdf=makePdf(letter,recipientName.trim(),template);
    const blob=pdf.output("blob");
    const file=new File([blob],`tellthem-for-${recipientName.trim()}.pdf`,{type:"application/pdf"});
    if(navigator.canShare?.({files:[file]}))await navigator.share({files:[file],title:`A letter for ${recipientName}`,text:"A few things I wanted you to know."});
    else downloadPdf();
  }
  function resetAll() {
    sessionStorage.removeItem(STORAGE_KEY);setQuestions([]);setAnswers({});setLetter("");setStep(0);setStage("home");setSaved(false);
  }

  return <div className="app-shell">
    <header className="topbar">
      <a className="brand" href="#" onClick={e=>{e.preventDefault();resetAll();}}><span className="brand-mark">t.</span><span>TellThem</span></a>
      <span className="top-note">A little space for honest words</span>
    </header>

    {stage==="home"&&<main>
      <section className="hero">
        <div className="eyebrow"><span className="eyebrow-dot"></span> A more meaningful conversation starts here</div>
        <h1>Some things are<br/><em>better said</em> from the heart.</h1>
        <p className="hero-copy">Seven romantic questions about someone special. Your honest thoughts become a personal letter you can keep, download, or share.</p>
        <div className="hero-actions"><button className="primary-btn" onClick={()=>document.getElementById("create-panel").scrollIntoView({behavior:"smooth"})}>Create your letter <span>↗</span></button><span className="micro-note">No login · No account · Your answers stay here</span></div>
        <div className="hero-art" aria-hidden="true"><div className="orbit orbit-one"></div><div className="orbit orbit-two"></div><div className="paper-card"><span className="paper-stamp">FOR YOU</span><div className="paper-script">Some words<br/>are worth<br/><i>keeping.</i></div><div className="paper-line"></div><div className="paper-sign">with love, always</div></div><span className="floating-heart heart-one">♡</span><span className="floating-heart heart-two">✳</span></div>
      </section>

      <section className="trust-strip">
        <div><strong>07</strong><span>questions per letter</span></div>
        <div><strong>{bank.total}</strong><span>romantic prompts</span></div>
        <div><strong>0</strong><span>accounts required</span></div>
      </section>

      <section className="create-section" id="create-panel">
        <div className="section-heading"><span className="eyebrow">MAKE IT PERSONAL</span><h2>Who are these words for?</h2><p>Tell us their name. Every question will be written around them.</p></div>
        <div className="choice-grid recipient-grid">
          {recipients.map(r=><button key={r.id} className={recipient===r.id?"choice-card selected":"choice-card"} onClick={()=>setRecipient(r.id)}><span className="choice-icon">♡</span><span>{r.label}</span><span className="choice-check">{recipient===r.id?"✓":"+"}</span></button>)}
        </div>
        <label className="recipient-name-label" htmlFor="recipient-name">Their name</label>
        <input id="recipient-name" className="recipient-name-input" value={recipientName} onChange={e=>setRecipientName(e.target.value)} placeholder="e.g. Alex" maxLength={40} />
        <div className="section-heading compact-heading"><span className="eyebrow">YOUR LETTER STYLE</span><h2>Choose a feeling.</h2><p>Your answers stay the same; this changes the look of your PDF.</p></div>
        <div className="template-grid">
          {templates.map(t=><button key={t.id} className={template===t.id?"template-card selected":"template-card"} onClick={()=>setTemplate(t.id)}><strong>{t.label}</strong><small>{t.hint}</small></button>)}
        </div>
        <button className="primary-btn start-btn" onClick={startSession}>Start my 7 questions <span>→</span></button>
        <p className="privacy-line">Every prompt is romantic, affectionate, and about the person you named. Skip anything you don't want to answer.</p>
      </section>

      <section className="how-section"><div className="section-heading"><span className="eyebrow">A SIMPLE LITTLE RITUAL</span><h2>Notice them. Put it into words.</h2></div><div className="how-grid"><article><span>01</span><h3>Name your person</h3><p>Choose who the letter is for and enter their name.</p></article><article><span>02</span><h3>Think about them</h3><p>Answer seven romantic questions about what makes them special to you.</p></article><article><span>03</span><h3>Give them your words</h3><p>Review the personalised question-and-answer letter and choose a PDF style.</p></article></div></section>
    </main>}

    {stage==="questions"&&current&&<main className="question-stage">
      <div className="question-top"><button className="text-btn" onClick={()=>step>0?goToStep(step-1):setStage("home")}>← Back</button><span>THOUGHTS ABOUT {recipientName.toUpperCase()}</span><button className="text-btn" onClick={resetAll}>Exit</button></div>
      <div className="progress-meta"><span>QUESTION {step+1} OF 7</span><span>{answeredCount} ANSWERED</span></div>
      <div className="progress-track"><div style={{width:`${(step+1)/7*100}%`}}/></div>
      <div className="question-card"><div className="question-category">{current.categoryLabel}</div><div className="question-number">0{step+1}</div><h1>{personalize(current.text,recipientName)}</h1><p>Think about {recipientName}. What would you genuinely say?</p><textarea value={answers[current.id]||""} onChange={e=>updateAnswer(e.target.value)} placeholder={`Write what you think about ${recipientName}...`} maxLength={1200} autoFocus/><div className="answer-meta"><span>Only your answers will appear in the letter.</span><span>{(answers[current.id]||"").length}/1200</span></div><div className="question-actions"><button className="secondary-btn" onClick={nextStep}>{step===6?"Finish letter":"Skip question"}</button><button className="primary-btn" onClick={nextStep}>{step===6?"Create my letter":"Next question"} <span>→</span></button></div></div>
      <div className="step-dots">{questions.map((q,i)=><button key={q.id} aria-label={`Go to question ${i+1}`} className={i===step?"active":(answers[q.id]?"answered":"")} onClick={()=>goToStep(i)}/>)}</div>
    </main>}

    {stage==="privacy"&&<main className="preview-stage info-page"><button className="text-btn" onClick={()=>setStage("home")}>← Back to TellThem</button><span className="eyebrow">YOUR PRIVACY</span><h1>Private by design.</h1><p>TellThem does not require an account or store your answers on an application server. Your answers are processed in this browser. We use GoatCounter, when configured, to count aggregate site visits; it does not receive the answers you type into TellThem.</p><h2>What stays in this browser?</h2><p>Your selected questions and answers are held in page memory and sessionStorage for the current tab. A small list of recent question-set identifiers is kept in localStorage to reduce repeated combinations. The answer text is not stored in that history.</p><h2>What happens when you share?</h2><p>Nothing is sent until you choose to download or share. If you use the device share sheet, the browser and destination app handle the file according to their own policies.</p><button className="secondary-btn" onClick={resetAll}>Clear this session</button></main>}

    {stage==="about"&&<main className="preview-stage info-page"><button className="text-btn" onClick={()=>setStage("home")}>← Back to TellThem</button><span className="eyebrow">ABOUT THE PROJECT</span><h1>For the things that are easier to write.</h1><p>TellThem is a little space to notice someone, answer romantic questions about them, and turn your own words into a personal letter.</p><p>There are no accounts, relationship scores, or promises about how another person will respond. You stay in control of what you write and whether you share it.</p></main>}

    {stage==="preview"&&<main className="preview-stage">
      <div className="preview-head"><span className="eyebrow">YOUR WORDS, YOUR WAY</span><h1>A letter for {recipientName}.</h1><p>Your answers are now paired with the questions that inspired them. Edit anything before sharing.</p></div>
      <div className={`letter-sheet letter-${template}`}><div className="letter-brand">TellThem <span>✳</span></div><div className="letter-recipient">For {recipientName}</div><textarea className="letter-editor" value={letter} onChange={e=>setLetter(e.target.value)} aria-label="Edit your personalised letter"/><div className="letter-foot">Made with honesty · TellThem</div></div>
      <div className="preview-actions"><button className="secondary-btn" onClick={()=>{setStage("questions");goToStep(6);}}>← Edit answers</button><button className="secondary-btn" onClick={downloadPdf}>↓ Download PDF</button><button className="primary-btn" onClick={shareLetter}>Share letter ↗</button></div>
      {saved&&<p className="success-note">Your PDF download has started.</p>}<button className="text-btn reset-link" onClick={resetAll}>Start a new letter</button>
    </main>}

    <footer className="footer"><VisitCounter/><div className="footer-brand">TellThem<span>✳</span></div><p>For the things that are easier to write.</p><div className="footer-links"><a href="#privacy" onClick={e=>{e.preventDefault();setStage("privacy");}}>Privacy</a><a href="#about" onClick={e=>{e.preventDefault();setStage("about");}}>About</a></div><small>© {new Date().getFullYear()} TellThem. Made with care.</small></footer>
  </div>;
}
