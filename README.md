# TellThem

TellThem is a browser-first romantic letter experience. Visitors enter the name of someone special, answer seven personalised romantic questions about that person, review a letter that pairs each question with their answer, and download/share a styled PDF.

## Stack
- Vite + React
- jsPDF for client-side PDF generation
- Browser sessionStorage for the current session
- localStorage only for recent question-set signatures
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

## Romantic question engine
- `src/data/questions.json` contains 70 original romantic prompts.
- All prompts are about the named recipient: admiration, little things, romance, connection, future, playful affection, and gratitude.
- Exactly seven varied questions are selected per session.
- Questions replace the `{{name}}` placeholder with the name entered by the visitor.
- The visitor writes answers about the named person; unanswered prompts are omitted from the letter.
- The letter includes each personalised question followed by the visitor's own answer.
- Recent question-set signatures reduce identical combinations in the same browser.

## Personalised PDF
Visitors choose Classic Letter, Romantic Blush, or Minimal before starting. The PDF includes the recipient's name, letter text, consistent typography, and page numbering. The visitor can edit the letter before download or share.

## Privacy
No account or application backend is used. Answers are held in React state and sessionStorage for the active browser tab. localStorage stores recent question-set identifiers only, not answer text. GoatCounter may be used for aggregate visit counting and does not receive letter answers.

## Deployment
GitHub Pages deployment uses GitHub Actions. Set the repository Actions variable `VITE_GOATCOUNTER_URL` to the GoatCounter count endpoint to enable the footer total.

## Content
The current question bank is newly written for TellThem and replaces the previous general-interest question collection.
