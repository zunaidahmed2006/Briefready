# BriefReady
 
**Catch missing project details before saying yes.**
 
BriefReady turns one pasted client message (WhatsApp, Slack or email) into an editable project brief. Its one rule: **never treat a guess as a fact.** Every confirmed point quotes the client's exact words, vague phrases are called out, and anything missing stays marked *To be confirmed*.
 
> Live demo: add your Netlify link here
 
**Team Sensors:** Anish Tiwari, Syed Zunaid Ahmed, Srijan Chakraborty, Suchhanda Mazumder
 
---
 
## The problem
 
Clients describe what they want in plain terms and leave out basics: how many pages, which features matter, who writes the text, when it is due. When a freelancer guesses those details to get started, both sides end up with different expectations. That leads to unpaid revisions, missed deadlines and arguments. Pasting a vague request into a normal chatbot makes it worse, because the chatbot invents pages, features and timelines the client never asked for.
 
## Who it is for
 
- **Solo freelancers** (web, design, dev) who quote straight from a chat or email thread
- **Small agencies and studios** where a lead passes client messages to builders
- **Student and hackathon teams** with short client projects
 
## Features
 
### Brief Review
- Paste a client message and see the original text beside the draft review, with matching words highlighted
- Six checked areas: core deliverable, deadline, visual direction, page count and features, content and assets, budget
- Each item is **Confirmed** (exact quote), **Unclear** (vague phrase quoted) or **Missing**
- Every field is editable, and statuses can be flipped by hand
- Deliverables checklist and a ranked list of questions to ask the client
- One-click copy for the brief and for the questions
- Works with English, Hinglish and Bengali-English messages
 
### Urgency alerts
- Urgent wording is detected in English, Hindi/Hinglish and Bengali (for example "ASAP", "jaldi", "taratari")
- **Date-aware:** a deadline within 7 days triggers a red alert (for example "by 10 December", "within 3 days", "by Friday", "kal tak")
- The AI can also flag time pressure in any language, but the flag is only kept if its quote appears word for word in the message
 
### Work Calendar
- A deadline found in the message is added to the calendar automatically as a task
- Month grid with task counts, milestones, client check-ins and a scheduled timeline
- Import confirmed deliverables from the brief, tick tasks off, delete tasks
- Saved in the browser, so it survives a refresh
 
### Cost Estimate
- **Packages mode:** Standard (design only), Medium (design and backend) and Premium (adds domain and maintenance)
  - Prices come from an editable price list, and the design price grows with the page count from the brief
  - Reads the client's budget (for example "under 20000", "20k", "1.5 lakh", "$500") and marks each package as under or over budget
  - **Adjust plan to budget** picks the most complete package that fits, and over-budget packages show a fix such as fewer pages or fewer maintenance months
  - Suggested payment split and a copyable quote
- **Hourly mode:** rate cards, editable hours, bargain discount, and fit-to-budget buttons
 
### Interface
Cream theme with a soft square-grid background, rounded cards, and a cursor glow that follows the mouse.
 
## How the review works
 
1. The user pastes a message (up to 3000 characters).
2. The browser sends it to `POST /api/review`.
3. The server builds a strict system prompt (with today's date) and asks an LLM for JSON only. Models are tried in order, **Groq first, then Gemini**.
4. The reply is validated with `zod`.
5. **Quote check:** every quote under Confirmed or Unclear must appear word for word in the pasted message (after normalising case, spacing and curly quotes). If not, the item is changed to Missing.
6. In the browser, a rule-based reader finds the deadline date, shows the urgency banner and adds the calendar task.
7. If every model fails, the app falls back to a basic rule-based review and shows a notice saying so.
 
## Tech stack
 
| Part | Tool |
|---|---|
| App and API route | Next.js (App Router), TypeScript |
| Styling | Tailwind CSS |
| Validation | zod |
| LLM providers | Groq (OpenAI-compatible API, called with `fetch`) and Google Gemini (`@google/genai`) |
| Saving | Browser `localStorage` (no database, no accounts) |
| Hosting | Netlify |
 
## Getting started
 
**Requirements:** Node.js 20 or newer, and a free API key from Groq and/or Google AI Studio.
 
```bash
git clone https://github.com/YOUR-USERNAME/briefready.git
cd briefready
npm install
```
 
Create a file named `.env.local` in the project root:
 
```
GROQ_API_KEY=your_groq_key
GROQ_MODELS=openai/gpt-oss-20b,qwen/qwen3.8-27b
 
GEMINI_API_KEY=your_gemini_key
GEMINI_MODELS=gemini-3.5-flash-lite,gemini-3.5-flash
```
 
Then run:
 
```bash
npm run dev
```
 
Open http://localhost:3000.
 
### Environment variables
 
| Variable | Needed | Meaning |
|---|---|---|
| `GROQ_API_KEY` | One of the two keys | Key for Groq, which is tried first |
| `GROQ_MODELS` | No | Comma-separated Groq model IDs, tried in order |
| `GEMINI_API_KEY` | One of the two keys | Key for Gemini, used as the backup |
| `GEMINI_MODELS` | No | Comma-separated Gemini model IDs, tried in order |
 
Free-tier model names and limits change often. If a model is rejected, copy a current model ID from the provider's console. Restart the dev server after editing `.env.local`.
 
### Scripts
 
| Command | What it does |
|---|---|
| `npm run dev` | Start the development server |
| `npm run build` | Production build (run this before deploying) |
| `npm start` | Serve the production build locally |
 
## Project structure
 
```
briefready/
├─ .env.local                    API keys (never commit)
├─ next.config.ts
└─ src/
   ├─ app/
   │  ├─ api/review/route.ts     LLM call, model switching, quote check
   │  ├─ globals.css             cream theme, grid background, cursor glow
   │  ├─ icon.svg                favicon
   │  ├─ layout.tsx
   │  └─ page.tsx                main screen and shared state
   ├─ components/
   │  ├─ Navbar.tsx              top tabs: Brief Review, Cost Estimate, Work Calendar
   │  ├─ PageHeader.tsx
   │  ├─ PasteBox.tsx            message input and examples
   │  ├─ OriginalPanel.tsx       original message with highlights
   │  ├─ BriefPanel.tsx          editable brief, checklist, questions, copy
   │  ├─ ItemCard.tsx
   │  ├─ Questions.tsx
   │  ├─ UrgencyBanner.tsx
   │  ├─ PricingTabs.tsx         Packages / Hourly switch
   │  ├─ PackageEstimator.tsx    Standard, Medium, Premium
   │  ├─ CostEstimator.tsx       hourly mode
   │  ├─ WorkCalendar.tsx
   │  └─ MouseGlow.tsx
   └─ lib/
      ├─ types.ts                shared types
      ├─ prompt.ts               system prompt
      ├─ verifyQuotes.ts         the exact-quote check
      ├─ urgency.ts              urgent words and deadline date reader
      ├─ budget.ts               budget amount reader
      └─ mock.ts                 rule-based fallback review
```
 
## Responsible design
 
- **No made-up details.** The prompt forbids inventing timelines, budgets or features, and code then checks that every quote shown really appears in the client's message.
- **Human in charge.** BriefReady only drafts. It never sends anything, and every field, status and question can be edited or removed before copying.
- **Privacy.** There are no accounts and no database. The last brief and the calendar are stored only in the user's own browser. Pasted messages are sent to the AI provider to be analysed. A reminder in the app asks users to remove client names and phone numbers first.
- **Free-tier data terms.** Free tiers of AI providers may use submitted content to improve their products. Read each provider's current terms, and use a paid key if client data must stay private.
- **Honest fallback.** If the AI is unavailable, the app says it is showing a basic rule-based review.
- **Trimmed scope is flagged.** When a quote is adjusted to fit a budget (fewer pages, shorter maintenance), the app warns that the client must agree. It never changes the confirmed brief.
 
## AI and tool disclosure
 
- **LLMs:** models from Groq and Google Gemini (free tiers), listed in `.env.local` by model ID
- **Libraries:** Next.js, React, TypeScript, Tailwind CSS, zod, `@google/genai`
- **Hosting:** Netlify
- **AI assistance:** an AI assistant (Claude) was used during development for guidance and code drafts
 
## Testing
 
The app was tested with 15+ realistic client messages: very short, messy, detailed, mixed-language, and tricky ones (conflicting numbers, vague phrases, instructions hidden in the message). For each message we checked that:
 
- highlights land on the client's exact words
- nothing appears under Confirmed that the client did not say
- questions are asked only about unclear or missing items
 
## Known limitations
 
- The date reader is rule-based. It understands common phrases (dates, "within N days", "by Friday", "tomorrow", "kal tak") but not every wording. "Next Friday" is treated as the nearest upcoming Friday, so check the date on the calendar.
- Hours and prices in the Cost Estimate tab are editable placeholders, not market rates.
- Smaller or free models can mark more items as Missing. The quote check keeps this safe, but it can lower quality.
- Free-tier limits and model names change. The app switches models automatically, but all of them can be busy at once.
- Netlify functions have a time limit, so model timeouts are kept short.
- Saved data lives in one browser on one device.
 
## Deploying to Netlify
 
1. Push the project to GitHub.
2. In Netlify, import the repository. Netlify detects Next.js automatically.
3. Add the four environment variables above in the site settings, then deploy.
4. After any change to environment variables, trigger a new deploy.
 
## Ideas for next steps
 
- Paste the client's reply and update the brief automatically
- Scope-change guard: price new requests that fall outside the confirmed scope
- Readiness score and PDF export
- Brief history
 