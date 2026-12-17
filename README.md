<p align="center">
  <img src="docs/banner.svg" alt="Risonote: your Notion notes, as a revision site" width="100%">
</p>

<p align="center">
  <a href="https://github.com/TsioryJonathan/risonote/actions/workflows/ci.yml"><img src="https://github.com/TsioryJonathan/risonote/actions/workflows/ci.yml/badge.svg" alt="CI status"></a>
  <a href="LICENSE"><img src="https://img.shields.io/badge/license-MIT-0f6b52" alt="MIT license"></a>
  <img src="https://img.shields.io/badge/Next.js-16-12352c" alt="Next.js 16">
  <img src="https://img.shields.io/badge/TypeScript-strict-12352c" alt="TypeScript, strict mode">
</p>

Risonote turns a Notion folder into a private website for revising. You keep writing your notes in Notion. The site splits them into lessons, shows them in a calm two-ink design, quizzes you, and remembers what you know on every device. An optional AI assistant answers from your own notes and shows its sources.

- [Features](#features)
- [Try it in two minutes](#try-it-in-two-minutes)
- [Connect your notes](#connect-your-notes)
- [Deploy](#deploy)
- [Write questions](#write-questions)
- [Write a mock exam](#write-a-mock-exam)
- [The assistant](#the-assistant)
- [Configuration](#configuration)
- [How it works](#how-it-works)
- [Security and limits](#security-and-limits)
- [Contributing](#contributing)

## Features

- **Notion stays the editor.** Change a note and the site follows within about five minutes, without a redeploy.
- **Long pages become lessons.** Every level-1 heading and every child page is a lesson. Empty sections are skipped.
- **Made for reading.** Headings, lists, to-dos, tables, callouts, toggles, equations, images and highlighted code. Anything else gets a link to Notion instead of disappearing.
- **Before and after code.** A code block with `// Before` and `// After` comments becomes two tabs.
- **Quizzes.** By course, by lesson, or only the questions you missed, with an explanation after each answer. Playable with the keyboard.
- **Mock exam.** A timed paper drawn from your own bank: choices, code to read and open questions, with a mark out of 20 and the lessons to read again. The assistant marks the open answers, or you do it yourself with a guide.
- **Synced progress.** Answers are saved on the device first, then in a Notion database, so it works offline and follows you from laptop to phone.
- **An assistant that knows your course** (optional). Ask a question, take an oral exam, have a mistake explained, or get new questions. It cites your lessons and sets apart what comes from elsewhere.
- **Private.** One password, signed sessions, and nothing readable without them.
- **Search** that ignores accents, **dark mode**, a phone layout, and an interface in **English or French**.

## Try it in two minutes

You need [Node.js](https://nodejs.org) 24 or later. The demo mode uses sample notes, so no Notion account or AI key is needed.

```bash
git clone https://github.com/TsioryJonathan/risonote.git
cd risonote
npm install
SITE_PASSWORD=demo SESSION_SECRET=demo DEMO_NOTES=1 npm run dev
```

Open <http://localhost:3000> and sign in with `demo`.

## Connect your notes

### 1. Arrange your pages

Create one root page. Each of its child pages is a course, named `CODE · Title` or `CODE - Title`:

```text
My courses                      <- root page
├── BIO1 · Cell biology         <- a course
│   ├── # Membranes             <- a lesson (level-1 heading)
│   ├── # Energy                <- a lesson
│   └── Exam notes              <- a lesson (child page)
└── HIS2 · Modern history
```

### 2. Create the integration

1. Create an internal integration on [notion.so/profile/integrations](https://www.notion.so/profile/integrations), allowed to **read** content. Add **insert** and **update** if you want synced progress. Copy its key into `NOTION_TOKEN`.
2. On your root page, open **•••**, then **Connections**, and add the integration. Child pages follow.
3. Copy the root page ID, the 32 characters at the end of its link, into `NOTION_ROOT_PAGE_ID`.

### 3. Sync progress (optional)

Inside the root page, create a database with exactly these properties:

| Property | Type |
|---|---|
| `Key` | Title |
| `Value` | Text |
| `Result` | Select: `Learned`, `To review`, `Read` |
| `Date` | Date |

Copy its **data source ID** from the database settings (**Manage data sources**, then **Copy data source ID**) into `NOTION_PROGRESS_SOURCE_ID`. Without it, progress simply stays on each device.

Then copy `.env.example` to `.env.local`, fill it in, and run `npm run dev`.

## Deploy

[![Deploy with Vercel](https://vercel.com/button)](https://vercel.com/new/clone?repository-url=https%3A%2F%2Fgithub.com%2FTsioryJonathan%2Frisonote&env=SITE_PASSWORD,SESSION_SECRET,NOTION_TOKEN,NOTION_ROOT_PAGE_ID&envDescription=See%20the%20configuration%20table%20in%20the%20README&envLink=https%3A%2F%2Fgithub.com%2FTsioryJonathan%2Frisonote%23configuration)

Any host that runs Next.js works too: `npm install`, `npm run build`, `npm start`. Variables are read when the server starts, except `NEXT_PUBLIC_LOCALE`, which is read during the build.

## Write questions

Questions are JSON files in `content/quiz`. Add yours, then import them in [`src/lib/questions.ts`](src/lib/questions.ts).

```json
{
  "id": "bio1-001",
  "course": "BIO1",
  "topic": "Membranes",
  "lesson": "Membranes",
  "text": "Why does a red blood cell burst in pure water?",
  "answer": "Water flows in",
  "wrong": ["Salt flows in", "Oxygen flows out", "The membrane dissolves"],
  "why": "Water moves towards the side with more solutes, which is inside the cell."
}
```

| Field | Meaning |
|---|---|
| `id` | Unique and permanent: progress is attached to it |
| `course` | The course code, exactly as in the Notion title |
| `topic` | Short name used in the list of things to review |
| `lesson` | The exact lesson title, or a Notion page ID without dashes |
| `wrong` | One to three wrong answers |
| `code` | Optional code shown under the question |

`npm test` checks your questions, including one thing that is easy to miss: whether the right answer gives itself away by being too often the longest or the shortest.

If your questions are private, keep your copy of this repository private too.

## Write a mock exam

An exam is one JSON file in `content/exam/`, listed in [`src/lib/exams.ts`](src/lib/exams.ts). Start from [`example.json`](content/exam/example.json).

| Field | Meaning |
|---|---|
| `id` | Unique and permanent: the last mark is attached to it |
| `course`, `title`, `minutes` | The course code, the name shown, and the time allowed |
| `parts` | Each part has a letter, a title and the points of one question |
| `plan` | How many questions to draw from each part. Write more than that, so every sitting is different |
| `items` | The questions, each with an `id`, a `part`, a `type`, a `lesson` and a `text` |

There are two types of question:

- **`choice`** has `options`, the positions of the `correct` ones counted from 0, an explanation in `why`, and optional `code`. With several right answers, each wrong pick cancels a right one.
- **`open`** has `criteria`, the points expected, and a `model` answer.

Answers and marking guides are not sent to the browser before the exam is handed in. With `AI_API_KEY`, the assistant marks each criterion and can explain any question. Without it, you compare your answer with the model and mark each point yourself. `npm test` checks your exams too. An empty list in `exams.ts` hides the feature.

## The assistant

Set `AI_API_KEY` and a chat bubble appears on every page except during quizzes and exams. Leave it empty and nothing of the assistant is shown.

| You can | How it works |
|---|---|
| **Ask a question** | It answers from your notes, with numbered links to the lessons. Anything else goes in a box labelled "Not from your course" |
| **Be quizzed out loud** | It asks one open question, you answer in your own words, it corrects you and gives a model answer |
| **Have a mistake explained** | A button after each wrong quiz answer |
| **Have an exam marked** | It marks each expected point of your open answers, then explains any question |
| **Get new questions** | Up to five, marked as AI questions and never counted in your progress |

It is a small retrieval-augmented generation (RAG) pipeline with no extra service to run:

```text
question ──> AI turns it into keywords ──> BM25 search in your notes ──> best 8 passages ──> AI answers with sources
```

- Notes are cut at their headings into passages of 1,200 characters at most, and are always as fresh as the site itself.
- There are no embeddings and no vector database. For a few courses, keyword search helped by query rewriting is enough. To swap it, replace [`retrieve.ts`](src/lib/assistant/retrieve.ts).
- Put doubtful points under a heading called `To check` and the assistant will not quiz you on them.

Any service with an OpenAI-compatible `chat/completions` route, streaming and JSON output should work. DeepSeek is the default and the only one tried so far:

```bash
AI_API_KEY=...
AI_BASE_URL=https://api.example.com/v1
AI_MODEL=the-model-name
```

Your questions and the passages needed to answer them are sent to that service, and it bills you. Hidden pages are never sent. The assistant can be wrong, so check your lesson.

## Configuration

| Variable | Required | Purpose |
|---|---|---|
| `SITE_PASSWORD` | Yes | Password of the site. Changing it signs every device out |
| `SESSION_SECRET` | Yes | Long random text that signs sessions (`openssl rand -hex 32`) |
| `NOTION_TOKEN` | Yes* | Key of your Notion integration |
| `NOTION_ROOT_PAGE_ID` | Yes* | Page whose child pages are the courses |
| `NOTION_PROGRESS_SOURCE_ID` | No | Data source of the progress database |
| `NOTION_HIDDEN_IDS` | No | Pages or blocks to never show, separated by commas |
| `AI_API_KEY` | No | Turns the assistant on |
| `AI_BASE_URL` | No | Address of the AI service, DeepSeek by default |
| `AI_MODEL` | No | Model name, `deepseek-flash` by default |
| `NEXT_PUBLIC_LOCALE` | No | `en` (default) or `fr` |
| `DEMO_NOTES` | No | `1` replaces Notion with sample notes |

\* Not needed with `DEMO_NOTES=1`.

**Colours** are six variables at the top of [`globals.css`](src/app/globals.css). **Texts** are in [`i18n.ts`](src/i18n.ts): a new language is one more dictionary, and TypeScript tells you what is missing.

## How it works

```text
Notion ──read──> split into lessons ──cache, 5 min──> pages ──> browser
   ^                                                               │
   └──────── progress database <──── /api/progress <──── answers ──┘
                                                   (saved locally first)
```

| Path | Role |
|---|---|
| `src/proxy.ts`, `src/lib/session.ts`, `src/lib/guard.ts` | Password and signed sessions |
| `src/lib/notion/` | Reading, splitting and caching the notes, and the demo notes |
| `src/components/blocks/` | Notion blocks to React |
| `src/lib/quiz.ts`, `src/lib/quiz-run.ts` | Drawing questions and running a quiz |
| `src/lib/exam.ts`, `src/components/exam/` | Drawing, sitting and marking a mock exam |
| `src/lib/assistant/`, `src/components/assistant/` | The assistant: passages, search, prompts, checks and screens |
| `src/lib/progress.ts` | Merging progress between devices |
| `src/lib/progress-store.ts` | The only file that writes to Notion |

Some choices worth knowing:

- **If Notion fails, your notes stay.** The last good copy is served until it answers again.
- **The latest answer wins** when two devices disagree, dated by the server so that a wrong clock does no harm.
- **Questions are never in public files.** They only reach the browser through signed-in pages.
- **The logic has no dependency**, so `npm test` runs without installing anything.

```bash
npm test            # logic, no installation needed
npm run typecheck
npm run build
npm run test:e2e    # needs the site running, see .github/workflows/ci.yml
```

## Security and limits

- Risonote is built for **one person**, with one password. It has no accounts or roles.
- Wrong passwords are slowed down, not limited in number. Use a long password, and add a rate limit on `/login` at your host if the address is public.
- Notion cannot restrict a key to a single database. A key allowed to save progress could technically edit the notes shared with it. The code only writes to the progress database, and a test covers it.
- Text inside your notes is given to the assistant as documents, not instructions, and the assistant has no tool: it cannot change your notes or your progress.
- A site password is not encryption. Do not publish notes that must stay strictly confidential.

Found a vulnerability? See [SECURITY.md](SECURITY.md).

## Contributing

Bug reports, translations and pull requests are welcome. Start with [CONTRIBUTING.md](CONTRIBUTING.md).

## License

[MIT](LICENSE) © 2026 Tsiory Jonathan

Fonts are served by `next/font` from Google Fonts under the SIL Open Font License. Risonote is an independent project, not affiliated with Notion.
