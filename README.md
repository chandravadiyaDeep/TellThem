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
- Question bank: `public/questions.json`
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
