# TellThem

TellThem is a browser-first relationship letter experience. Visitors choose a relationship context and conversation mood, receive seven varied questions from a question bank, write answers, edit a draft letter, and download/share it as a PDF.

## Stack
- Vite + React
- JavaScript
- jsPDF for client-side PDF generation
- Browser sessionStorage for the current session
- localStorage only for a small list of recent question-set signatures
- No application backend, database, authentication, or account system

## Run locally
```bash
npm install
npm run dev
```

Build:
```bash
npm run build
npm run preview
```

## Question engine
- Question bank: `src/data/questions.json` (498 unique prompts); `public/questions.json` is retained as a static copy.
- 7 questions are selected per session.
- Fisher–Yates shuffle randomizes the eligible pool.
- The selector attempts to avoid recent identical combinations on the same browser.
- Theme selection narrows the pool; if fewer than seven questions exist, the engine fills from the remaining eligible pool.
- Intimacy prompts are excluded unless the visitor confirms they are 18 or older.
- No answers are sent to a server.

## Privacy note
Answers are held in React state and sessionStorage for the active browser tab. The app stores recent question-set identifiers in localStorage, not the visitor's answers. Sharing sends the generated PDF only after the visitor explicitly chooses the share action. Device, browser, operating system, and share-target behavior are outside the site's control.

## Content provenance — action required before public launch
The initial question bank was extracted from material supplied by the project owner. The material appears to contain editorial/article content. The owner must confirm they have permission or a suitable license to republish the question wording publicly. Until that is confirmed, treat this as a development import, not cleared production copy. Replace or rewrite prompts where publication rights are uncertain. Promotional article fragments and unrelated page copy were excluded.

## Deployment
This is a static frontend. Deploy the repository to Vercel, Netlify, or GitHub Pages with build command `npm run build` and output directory `dist`. No backend environment variables are required.

## Important MVP limitation
The generated letter is a structured editable draft assembled from the visitor's answers, not an AI-written relationship assessment or a guarantee of any recipient's reaction. The visitor should review and edit it before sharing.


## Visitor counter (GitHub Pages)
The footer uses GoatCounter, a privacy-friendly hosted analytics service. It counts a visit when someone first opens the site in a session; a visitor who opens the page and leaves immediately is still counted. Repeat page loads within the same session are not counted as new visits by default. The displayed total is the site's overall total, not a per-browser local number.

To activate it:
1. Create a free site at [GoatCounter](https://www.goatcounter.com/) and verify the TellThem site domain.
2. In the GoatCounter site settings, enable **Allow adding visitor counts on your website**.
3. In this GitHub repository, open **Settings → Secrets and variables → Actions → Variables → New repository variable**.
4. Set the variable name to `VITE_GOATCOUNTER_URL` and its value to `https://YOUR-CODE.goatcounter.com/count` (replace YOUR-CODE with the exact site code GoatCounter gives you).
5. Run the **Deploy to GitHub Pages** workflow once, or push a new commit.

The counter starts at zero for a newly created GoatCounter site. GoatCounter may cache the public displayed total for up to four hours. If the variable is not configured, the footer safely displays 0 until analytics is connected; no fake/local-only count is presented as a global total.

## GitHub Pages deployment
The repository includes a GitHub Actions deployment workflow. In **Settings → Pages**, set **Build and deployment → Source** to **GitHub Actions**. The Vite base path is configured for this repository's project site URL (`/TellThem/`).
