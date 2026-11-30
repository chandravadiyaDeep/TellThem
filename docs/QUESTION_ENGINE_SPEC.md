# TellThem Question Engine

## Imported question inventory
- 498 distinct question prompts were extracted from the uploaded text.
- Promotional blocks, recommendations, and article navigation fragments were excluded.
- Prompts are grouped into 12 app categories: deep, fun, playful & juicy, cute, romantic, intimacy (18+), serious, flirty, random, important conversations, love, and new relationship.
- The source contains boyfriend-oriented editorial framing. The app's UI uses inclusive recipient choices and avoids repeating that framing in its own interface.

## Session contract
- Exactly seven questions are selected for a standard session.
- A new Fisher–Yates shuffle is performed for every session.
- The selector draws round-robin across shuffled categories to create variety.
- Mood filters narrow the eligible category pool.
- The engine excludes intimacy prompts unless the visitor explicitly confirms being 18 or older.
- It attempts to avoid the last 12 question-set combinations stored in that browser's localStorage.
- The question list and answers are processed client-side.
- Answers are held in React state and sessionStorage for the current tab; they are not transmitted to a backend.

## Important content-rights gate
The supplied source appears to be article-style editorial material. The prompts are included as a working import from material supplied by the project owner, not as a representation that TellThem owns the copyright. Before the public launch, confirm permission/licensing for the exact wording or replace prompts with independently authored versions. Do not publish article introductions, third-party promotional content, or copied editorial descriptions.

## Future improvements
- Add an editorially reviewed original question bank with provenance metadata per prompt.
- Add question-level tags for relationship stage, emotional intensity, and suitable context.
- Add a balanced session mix configured by product analytics without collecting answers.
- Add a deterministic test mode for QA, not for ordinary visitor sessions.
- Add content review and age-safety review for the 18+ collection.
