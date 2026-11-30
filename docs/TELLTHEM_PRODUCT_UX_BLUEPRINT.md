# TellThem — Product, UX & Implementation Blueprint

> A private-by-default, no-account experience that helps someone put an important feeling into words and turn it into a thoughtful, shareable letter.

**Status:** Product foundation / pre-implementation  
**Product:** TellThem  
**Primary acquisition:** Instagram Reels, with six relationship-content themes  
**MVP principle:** One focused experience, instant value, no sign-up, no database.

---

## 1. Product vision

TellThem helps people express what is difficult to say out loud. A visitor arrives from a specific emotional moment, chooses the kind of message they want to create, answers thoughtful prompts, sees a personalized letter, and downloads or shares it as a PDF.

The product should feel emotionally intelligent, safe, inclusive, calm, and easy to finish on a phone.

### Product promise

**“Some things are easier to write. TellThem helps you find the words.”**

Do not promise that a letter will fix a relationship, guarantee a response, or change someone's feelings. The product supports expression; it does not control the recipient's reaction.

### MVP audience

People navigating:
- Falling in love and new feelings
- Everyday relationship and partnership
- Complicated love, uncertainty, and one-sided feelings
- Breakups, regret, and closure
- Shared memories and milestones
- Moving on, acceptance, and self-respect

Use inclusive language. Support girlfriend, boyfriend, partner, and other self-described relationship contexts, including gay and lesbian relationships. Do not force a visitor to disclose identity when it is not needed to generate the letter.

---

## 2. Acquisition-led product strategy

TellThem is a content-to-experience funnel, not a conventional content blog.

1. A Reel names a recognizable emotional situation.
2. The Reel gives a meaningful emotional insight or hook.
3. Its CTA points to one matching TellThem experience.
4. The landing page continues the same emotional context.
5. A short questionnaire helps the visitor personalize a message.
6. A preview lets the visitor review and edit.
7. The visitor downloads or shares a polished PDF.

### Six content-to-product pillars

| Instagram pillar | User intent | Initial TellThem experience |
|---|---|---|
| Falling in Love | Confess a crush, express new feelings | Love / confession letter |
| Relationship | Appreciate a partner, explain needs, reconnect | Appreciation / honest conversation letter |
| Complicated Love | Explain uncertainty, express unsaid feelings | Unspoken feelings letter |
| Breakup | Say goodbye, apologize, seek personal closure | Closure / unsent letter |
| Memories | Celebrate a moment, anniversary, or shared story | Memory letter |
| Moving On | Accept change, write for oneself, reclaim boundaries | Self-reflection / moving-forward letter |

Every Reel should map to one clear destination and one matching CTA. Avoid sending all viewers to a generic homepage when a relevant deep link can preserve intent.

### CTA principles

- Make the action specific: “Write the message you never sent.”
- Set accurate expectations: “Create a personal letter” rather than “Get them back.”
- Do not manufacture urgency, shame, jealousy, or fear.
- Do not use manipulative claims or guarantee relationship outcomes.

---

## 3. MVP scope

### In scope

- Mobile-first landing page
- Six emotional pathways, with a small curated set of letter intents
- Inclusive recipient / relationship selection where relevant
- Guided questionnaire with genuinely useful questions
- Progress indicator and back/edit navigation
- Input validation and clear optional fields
- Live or generated letter preview
- In-browser editing before export
- Downloadable, print-quality PDF
- Native share capability where available, with download fallback
- Local browser draft persistence, with explicit privacy messaging
- Clear reset / delete draft action
- Responsive, accessible, fast interface
- Basic privacy, terms, and contact/about information
- Lightweight, privacy-respecting aggregate analytics only if explicitly configured; never send questionnaire answers or letter content to analytics

### Not in MVP

- User accounts or login
- Server database
- Public profiles or feeds
- Sending messages to recipients
- Contact-book access
- Cloud sync across devices
- AI-generated relationship advice
- Paid subscriptions or checkout
- Two-person answer matching / reveal workflow
- Claiming clinical, therapeutic, or counseling outcomes

Keep the two-person relationship questionnaire/reveal concept as a separate future product experiment. TellThem MVP creates a letter for one visitor to review and share.

---

## 4. Core experience and information architecture

### Primary routes

- `/` — landing page and intent discovery
- `/create/:intent` — guided letter questionnaire
- `/preview` — letter preview and editing
- `/privacy` — privacy and local-data explanation
- `/terms` — terms and responsible-use boundaries

Route structure can be adapted to the eventual framework. Preserve the same user journey.

### Landing page sections

1. **Hero:** Clear value proposition, one primary CTA, short reassurance (“No account. Your words stay in this browser.” only when technically true).
2. **Choose your moment:** Six pathways with concise, emotionally specific descriptions.
3. **How it works:** Choose → Answer → Preview → Download.
4. **Example output:** A clearly labeled fictional/sample letter, not a fabricated testimonial.
5. **Privacy promise:** Explain local processing and draft storage precisely.
6. **FAQ:** PDF download, privacy, editing, sharing, and supported devices.
7. **Footer:** Privacy, terms, contact, and brand identity.

### Questionnaire journey

1. Pick a letter purpose.
2. Choose recipient / relationship wording only when it changes the copy.
3. Answer a short sequence of prompts.
4. Review a summary of answers.
5. Generate a first draft from curated templates and answer slots.
6. Edit the letter directly.
7. Choose a visual template and download/share.

Aim for 5–8 meaningful questions in the first flow. Use progressive disclosure for optional details; avoid a long survey.

---

## 5. Question and template content standard

Question quality is central to product quality. The prompts must elicit real, specific, emotionally useful details—not generic answers that produce interchangeable letters.

### Question-writing rules

- Ask one thing at a time.
- Use natural, conversational language.
- Invite a concrete memory, moment, behavior, or feeling.
- Avoid leading questions that presume the recipient's feelings or wrongdoing.
- Avoid guilt-inducing, coercive, threatening, or manipulative prompts.
- Make sensitive details optional.
- Never request passwords, precise location, phone numbers, intimate images, or unnecessary identifying information.
- Do not ask the user to reveal another person's private information.
- Offer “I'd rather not answer” or skip where appropriate.
- Keep answer lengths bounded and show character guidance.
- Use inclusive terms such as “the person,” “your partner,” or the visitor's selected wording.
- Explain why a question is asked when it may feel personal.

### Drafting quality rules

- Use the visitor's own facts and phrases as the source of specificity.
- Do not invent events, promises, dates, apologies, or the recipient's thoughts.
- Preserve the selected intent and tone.
- Avoid exaggerated claims, melodrama, clichés, and fake certainty.
- Keep the letter readable and human; vary sentence rhythm.
- Let the user edit every sentence before download.
- Clearly label generated / sample content as a draft for the visitor to review.

### Example: appreciation letter question set

1. “What do you appreciate most about this person?”
2. “Can you remember a small moment when they made you feel cared for?”
3. “What is something they do that you may not thank them for often?”
4. “What do you enjoy doing together?”
5. “What would you like them to know today?”
6. “How should the letter feel?” — warm, heartfelt, playful, simple, or deeply emotional.
7. “Is there anything you want to leave out?”

### Example: unspoken feelings question set

1. “What is the one thing you have wanted to tell them?”
2. “When did you first notice these feelings?”
3. “What moment made those feelings stronger?”
4. “What makes it difficult to say this directly?”
5. “What do you hope they understand, without expecting a particular answer?”
6. “What tone feels right?” — gentle, honest, hopeful, or calm.
7. “Would you like this to be a message you send, or a letter just for yourself?”

### Content library structure

Maintain authored, versioned content as local project data:
- Intent metadata: id, title, description, audience, CTA/source mapping
- Question definitions: id, prompt, helper text, input type, required/optional, max length
- Template sections: opening, context, details, closing
- Tone variants: warm, sincere, gentle, playful, reflective
- Safety / exclusion guidance
- Example preview data, always fictional and labeled

Write and review each intent's questions and templates before coding it. Do not rely on filler questions or one universal template for every emotional context.

---

## 6. Visual design direction

### Brand personality

- Intimate, thoughtful, emotionally warm
- Modern editorial rather than generic “dating app”
- Expressive but restrained
- Premium-feeling without looking expensive or exclusive
- Inclusive without reducing people to labels

### Recommended visual concept: Warm editorial stationery

The interface should evoke a personal note, a beautifully typeset letter, and a quiet place to think. Use a warm paper-like canvas, ink-like text, subtle rose/clay accents, and understated borders. Keep the form UI crisp and contemporary so it remains easy to use.

### Initial design tokens

These are starting values to validate in real screens, not immutable brand law.

| Token | Value | Use |
|---|---|---|
| `color-paper` | `#FBF8F4` | Main background |
| `color-surface` | `#FFFFFF` | Cards / form surfaces |
| `color-ink` | `#282321` | Primary text |
| `color-muted` | `#766D68` | Supporting text |
| `color-accent` | `#A6535B` | Primary action / emphasis |
| `color-accent-soft` | `#F4E7E5` | Selected state / soft surface |
| `color-border` | `#E8DED8` | Dividers and outlines |
| `color-success` | `#356B52` | Confirmation |
| `color-danger` | `#A33D3D` | Validation errors |

### Typography

- Display / editorial headings: a readable expressive serif (e.g. Cormorant Garamond or Lora).
- UI, body, form labels: a highly legible sans serif (e.g. Inter or DM Sans).
- Use no more than two font families.
- Body text should remain comfortable on small screens; avoid thin weights and low contrast.
- Load fonts efficiently and provide system fallbacks.

### Layout and components

- A centered content column with generous whitespace.
- Mobile-first form width; avoid wide desktop forms.
- Letter preview should resemble a printable page, while remaining editable and responsive.
- Buttons should have clear hierarchy and generous touch targets.
- Selection cards need visible selected, hover, focus, and disabled states.
- Use icons consistently from one SVG icon family; do not use emoji as interface icons.
- Avoid excessive glassmorphism, neon gradients, floating decorations, noisy backgrounds, and over-animated transitions.

### Motion

- Use subtle transitions to communicate progress and selection.
- Keep transitions short and purposeful.
- Respect `prefers-reduced-motion`.
- Never make animation a prerequisite for understanding or completing a step.

---

## 7. UX behavior and accessibility requirements

- Semantic HTML and native controls wherever possible.
- Full keyboard navigation and visible focus indicators.
- Labels and descriptions programmatically associated with inputs.
- Errors shown next to the affected field, in plain language.
- Preserve valid answers when navigating backward or correcting an error.
- Announce progress and validation feedback accessibly.
- Do not rely on color alone to convey selected / error / success states.
- Ensure text reflows at 320px width and browser zoom.
- Test long names, long answers, and unusually long words.
- Meet WCAG 2.2 AA contrast targets where applicable.
- Support reduced motion and avoid flashing effects.
- Confirm touch targets are comfortably usable.
- Ensure PDF text remains selectable and legible; provide an accessible HTML preview as the primary editable form.
- Do not auto-submit, auto-share, or trigger downloads without a clear user action.

---

## 8. Privacy-first, browser-only architecture

### Core principle

Questionnaire answers, drafts, and generated documents stay in the user's browser. There is no application database and no account system in the MVP.

### Suggested client-side architecture

- Static frontend application.
- Intent/question/template content bundled with the frontend.
- In-memory application state as the source of truth while the page is open.
- Optional `sessionStorage` for short-lived recovery during the current tab session.
- Optional `localStorage` only for a user-requested “remember this draft on this device” feature, with an explicit explanation and a clear delete control.
- Client-side PDF rendering.
- No server endpoint receives answers or letter text.
- No third-party AI/API call with private answers in MVP.
- Do not put answers in URL query parameters, route segments, analytics events, console logs, or error-monitoring payloads.

### Data lifecycle

1. Visitor enters answers.
2. Answers are held in browser memory.
3. Optional local draft persistence occurs only under the declared behavior.
4. Preview is rendered locally.
5. PDF is generated locally.
6. Visitor downloads or shares via the operating system/browser.
7. Reset clears in-memory state and any TellThem-owned browser draft keys.

### Privacy language must be accurate

Do not say “nothing is stored” if browser storage is used. State exactly whether data remains in memory, session storage, or local storage, what happens when the tab closes, and how users can clear it.

Browser-only does not mean invisible to the browser, device, extensions, OS share sheet, or a user who has access to the device. Never promise absolute privacy.

### PDF and share behavior

- Generate PDF locally using a client-side library selected after stack confirmation.
- Include sensible margins, readable type, page-break control, and metadata minimization.
- Use a safe filename such as `tellthem-letter.pdf`; do not include private answers in the filename.
- Prefer native Web Share API for an explicit share action when supported.
- Provide a download fallback.
- Do not send email, SMS, or messages automatically.
- Revoke temporary object URLs after use where relevant.

---

## 9. Suggested technical approach

The repository is currently a blank starting point. Choose the stack after reviewing deployment preferences and the first implementation requirements.

**Recommended default:** Next.js (App Router) + TypeScript + Tailwind CSS, deployed as a static-capable frontend where feasible.

Potential components:
- `IntentSelector`
- `RecipientSelector`
- `QuestionStep`
- `ProgressIndicator`
- `AnswerSummary`
- `LetterComposer`
- `TemplatePicker`
- `PdfDownload`
- `PrivacyNotice`

Potential content modules:
- `intents`
- `questions`
- `letter-templates`
- `tone-guides`
- `sample-letters`

Keep content separate from UI so question wording and templates can be improved without rewriting components.

Avoid backend infrastructure until a validated feature truly needs it. Do not add authentication, database, or server-side answer processing for the MVP.

---

## 10. Analytics and acquisition measurement

The primary success metric is completed useful outputs per relevant landing-page visit—not raw views.

Measure, if privacy-respecting analytics are enabled:
- Landing page view by non-sensitive campaign/source label
- Intent selected
- Questionnaire started
- Questionnaire completed
- Preview opened
- PDF download clicked
- Share action selected

Never collect question text, answers, letter preview, recipient name, or other personal content in analytics. Do not encode emotional category in a way that identifies an individual; use broad campaign attribution only where appropriate and disclosed.

Funnel:
`Reel reach → profile visits → link clicks → landing visits → questionnaire starts → preview → PDF download/share`

Use campaign-specific links or non-sensitive UTM parameters to understand which Reels bring useful traffic.

---

## 11. Delivery roadmap

### Phase 0 — Foundation
- Confirm product scope and design direction.
- Confirm framework and deployment target.
- Create design tokens and component rules.
- Create content schema for intents, questions, and templates.

### Phase 1 — First complete vertical slice
- Build landing page.
- Implement one excellent intent: appreciation / love letter.
- Build questionnaire, review, editable preview, and local PDF download.
- Verify local-only data behavior and privacy copy.

### Phase 2 — Expand the emotional library
- Add confession / unspoken feelings.
- Add complicated relationship and honest conversation.
- Add breakup / closure.
- Add memory letter.
- Add moving-on / self-reflection.
- Review questions and outputs for distinctness and quality.

### Phase 3 — Polish and launch readiness
- Responsive and accessibility audit.
- PDF testing across browsers and devices.
- Performance and metadata / SEO.
- Analytics only after privacy review.
- FAQ, terms, privacy, and content QA.
- Test the complete journey from Instagram link to downloaded PDF.

### Definition of done

- A first-time mobile visitor can finish without an account.
- Each intent has distinct, human-sounding questions and a relevant template.
- Visitor can edit the output before downloading.
- PDF is readable and correctly paginated.
- No questionnaire answer is sent to an application server or analytics vendor.
- Browser storage behavior is documented and clearable.
- Core flow works with keyboard, touch, and reduced-motion preferences.
- Errors, empty states, and refresh behavior are handled gracefully.

---

## 12. Working agreement for future implementation

- Treat this document as the product and design baseline.
- Inspect the repository before choosing or changing architecture.
- Work in small, testable increments.
- Preserve the no-login / no-database MVP constraint unless the owner explicitly changes it.
- Keep all content truthful, inclusive, consent-aware, and non-manipulative.
- Add comments to code where they clarify non-obvious logic.
- Before calling a feature complete, test its real user journey and edge cases.
- Update this document when an intentional product decision changes.

---

## 13. Design inspiration and attribution

This blueprint is an original TellThem-specific specification. Its workflow takes inspiration from the public **UI UX Pro Max** project's broad approach to design reasoning: identify the product category, choose a coherent visual system, define reusable tokens and patterns, specify component behavior, and validate the result with accessibility and responsive checks.

Reference: [nextlevelbuilder/ui-ux-pro-max-skill](https://github.com/nextlevelbuilder/ui-ux-pro-max-skill)

No source skill files, datasets, or templates are copied into this repository. This document records TellThem decisions and implementation guidance, not a redistributed copy of the reference project.

---

**Next implementation action:** initialize the empty repository with the selected frontend stack, then build the landing page and one fully working letter flow before expanding all six pathways.
