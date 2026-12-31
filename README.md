# BriefReady

**Clarity before commitment.**

"Build me a modern website and finish it quickly."

If you've done client work, you've had a message like this. What does "modern" mean? How quick is quickly? What's the budget? If you guess, you often find out you guessed wrong after the work is done.

BriefReady helps you catch that early. Paste the client's message and it sorts it into three piles:

- **Confirmed:** they said it, clearly
- **Unclear:** they said it, but it could mean several things
- **Missing:** they didn't say it, and you need to know

The one rule behind all of it: **an assumption is never a requirement.**

## What you get

- The client's own words next to each Confirmed and Unclear point, so you can check it yourself
- A warning when the AI quotes something that isn't in the message. It never counts as Confirmed
- A checklist that keeps "they asked for this" apart from "you might want to suggest this"
- Questions to send back to the client, the most urgent first
- A project brief you can edit and copy

There's no sign-up and no database. Refresh the page and your work is gone, so copy anything you want to keep.

## Run it on your computer

You'll need [Node.js](https://nodejs.org) 20.9 or newer and a [Gemini API key](https://aistudio.google.com/apikey).

```bash
git clone https://github.com/It-A-tec/BriefReady.git
cd BriefReady
npm install
cp .env.example .env.local
```

Open `.env.local`, paste your key after `GEMINI_API_KEY=`, and start the app:

```bash
npm run dev
```

Then visit http://localhost:3000 and try one of the samples.

## Settings

| Variable | Needed? | What it does |
| --- | --- | --- |
| `GEMINI_API_KEY` | Yes | Your Gemini key |
| `GEMINI_MODEL` | No | Which model to use. The default is `gemini-3.6-flash` |
| `GEMINI_BASE_URL` | No | Only for tests, to point at a fake server |

**Keep your key to yourself.** The app only uses it on the server. Don't commit `.env.local`, and don't rename the key to start with `NEXT_PUBLIC_`, because that would send it to the browser.

## Put it online

1. Push the project to GitHub.
2. Import it on [Vercel](https://vercel.com/new).
3. Add `GEMINI_API_KEY` under Environment Variables.
4. Deploy and try a sample on the live link.

Remember that anyone with the link can use up your Gemini quota.

## When something goes wrong

**"The AI service is not configured correctly"**
Check your API key and model name.

**"The AI service is busy or its usage limit is reached"**
Wait a little and try again, or switch `GEMINI_MODEL` to another model.

**"Could not read package.json"**
You're in the wrong folder. `cd` into the one that has `package.json`.

After changing `.env.local`, restart the app. After changing a setting on Vercel, redeploy.

## Testing

```bash
npm run typecheck
npm test
npm run build && npm run test:e2e
```

The browser tests need Playwright (`npx playwright install chromium`). They use a fake Gemini, so they tell you the app works, not that the AI's answers are good. To check real answers, keep `npm run dev` running and run `npm run qa:live` in a second terminal. It uses your quota, and you judge the results yourself.

## Under the hood

Built with Next.js, React, TypeScript, Tailwind CSS, Zod and Google Gemini, tested with Vitest and Playwright.

```
app/          pages and the analyse API
components/   the interface
lib/          AI connection, quote checking, brief builder
types/        shared types
tests/        unit and API tests
scripts/      browser tests and live checks
```

Want a different AI? Implement `AIProvider` in `lib/ai-provider.ts` and return it from `getProvider()`.

## What it can't do

- Finding a quote proves the words are there, not that the AI understood them. Read them.
- The title and summary are written by AI and aren't quote-checked.
- Missing points, questions and suggestions are the AI's judgement. Look them over before you send anything.
- The limit of 10 requests a minute per visitor is only a basic guard, not a spending cap.

## Privacy

Your text is sent to Google Gemini to be analysed. BriefReady doesn't save it. Please leave out passwords, personal details and anything confidential. On Gemini's free tier, Google may use what you send to improve its products, so check the terms for your plan.
