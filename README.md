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

In short: you already wrote the notes. Now you might actually reread them :)

> The idea came from [@colombefioren](https://github.com/colombefioren). Thank you! Every quiz you fail here is a little bit her fault ;)

- [Features](#features)
- [Screenshots](#screenshots)
- [Try it in two minutes](#try-it-in-two-minutes)
- [Connect your notes](#connect-your-notes)
- [Structure your notes](#structure-your-notes)
- [Deploy](#deploy)
- [Write questions](#write-questions)
- [Write a mock exam](#write-a-mock-exam)
- [The assistant](#the-assistant)
- [Configuration](#configuration)
- [How it works](#how-it-works)
- [Security and limits](#security-and-limits)
- [Contributing](#contributing)
- [Thanks](#thanks)

## Features

- **Notion stays the editor.** Change a note and the site follows within about five minutes, without a redeploy.
- **Long pages become lessons.** Every level-1 heading and every child page is a lesson. Empty sections are skipped.
- **Made for reading.** Colours, highlights, columns, tabs, tables, callouts, toggles, equations, videos, files, code and [everything else Notion gives](#what-is-shown). The rest gets a link to Notion instead of disappearing.
- **Before and after code.** A code block with `// Before` and `// After` comments becomes two tabs.
- **Quizzes.** By course, by lesson, or only the questions you missed, with an explanation after each answer. Playable with the keyboard.
- **Mock exam.** A timed paper drawn from your own bank: choices, code to read and open questions, with a mark out of 20 and the lessons to read again. The assistant marks the open answers, or you do it yourself with a guide.
- **Synced progress.** Answers are saved on the device first, then in a Notion database, so it works offline and follows you from laptop to phone.
- **An assistant that knows your course** (optional). Ask a question, take an oral exam, have a mistake explained, or get new questions. It cites your lessons and sets apart what comes from elsewhere. Yes, it did read the whole chapter.
- **Private.** One password, signed sessions, and nothing readable without them.
- **Search** that ignores accents, **dark mode** for the night before the exam, a phone layout, and an interface in **English or French**.

## Screenshots

### From Notion to the site

| What you write in Notion | What you get |
|---|---|
| ![A Notion page with headings, a callout, coloured text and a table](docs/screenshots/notion-page.jpg) | ![The same content as a lesson of the site](docs/screenshots/from-notion.png) |

### The assistant

![The assistant answers a question, cites the lesson and sets apart what is not in the notes](docs/screenshots/assistant.png)

It answers from your notes with links to the lessons, and puts anything else in its own box. It is also one click away on every lesson:

![The assistant open next to a lesson](docs/screenshots/bubble.png)

### The mock exam

| The clock is ticking | The moment of truth |
|---|---|
| ![An exam question about a piece of code, with the time left](docs/screenshots/exam.png) | ![The mark out of 20, part by part](docs/screenshots/exam-result.png) |

Each open answer is marked point by point, with a reason:

![An open answer with its marking guide and comments](docs/screenshots/exam-marking.png)

### Everything else

| | |
|---|---|
| ![Home page with three courses](docs/screenshots/home.png) **Home.** Pick up where you left off | ![A quiz question](docs/screenshots/quiz.png) **A quiz.** Keys 1 to 4 work too |
| ![Lists, columns, tabs and a table](docs/screenshots/formats.png) **Notion formats.** Columns, tabs, colours and more | ![Home page in dark mode](docs/screenshots/dark.png) **Dark mode.** For when the exam is tomorrow |

<img src="docs/screenshots/phone.png" width="260" alt="A lesson on a phone">

*Taken with the sample notes. The assistant's words were written for these pictures. Yours will answer in its own way.*

## Try it in two minutes

You need [Node.js](https://nodejs.org) 24 or later. The demo mode uses sample notes, so no Notion account or AI key is needed.

```bash
git clone https://github.com/TsioryJonathan/risonote.git
cd risonote
npm install
SITE_PASSWORD=demo SESSION_SECRET=demo DEMO_NOTES=1 npm run dev
```

Open <http://localhost:3000> and sign in with `demo`. Very secure, we know :)

## Connect your notes

### 1. Arrange your pages

Create one root page. Each of its child pages is a course:

```text
My courses                      <- root page
├── BIO1 · Cell biology         <- a course
│   ├── # Membranes             <- a lesson (level-1 heading)
│   ├── # Energy                <- a lesson
│   └── Exam notes              <- a lesson (child page)
└── HIS2 · Modern history
```

The site finds the courses and lessons by itself. [Structure your notes](#structure-your-notes) explains how to write them.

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

## Structure your notes

There is nothing to tag or import: the site reads the shape of your pages. If your notes are a mess, it will be a very faithful mess :)

### A page to copy

This is the content of a course page named `BIO1 · Cell biology`, where `#` stands for a Notion heading:

```text
What this course is about...          <- lesson "Introduction"

# Membranes                           <- lesson "Membranes"
A membrane separates the cell from its surroundings.
## Osmosis                            <- a part of the lesson
Water moves towards the side with more solutes.
### Example                           <- a smaller part
A red blood cell bursts in pure water.
## To check                           <- the assistant never quizzes you on this
Is the exact pressure part of the exam?

# Energy                              <- lesson "Energy"
...
```

### The rules

| In Notion | On the site |
|---|---|
| Child page of the root page | A course, named `CODE · Title`. Put a space on each side of the `·` or `-` |
| Heading 1 in a course | A new lesson, up to the next heading 1 |
| Child page in a course | A lesson, with the whole page as its content |
| Text before the first heading 1 | A lesson called "Introduction" |
| Heading 1 that is only a date, such as `05/10/2026` | A lesson called "Session of 05/10/2026" |
| Headings 2 and 3 | The parts of a lesson |
| Lesson with nothing in it | Not shown |

### What is shown

| | Formats |
|---|---|
| **Text** | Bold, italic, underline, strikethrough, inline code and equations, links, mentions, the nine text colours and the nine highlights |
| **Blocks** | Paragraphs, headings (also the ones that fold), bulleted, numbered and lettered lists, to-dos, quotes, callouts, toggles, dividers, code, equations, tables with header rows and columns, and their colours |
| **Layout** | Columns, which stack on a phone, tabs, synced blocks and tables of contents |
| **Media** | Images, videos, sounds, and players for YouTube, Vimeo and Loom |
| **Cards that open a new tab** | PDFs, files, bookmarks, embeds and link previews |
| **Links to Notion** | Databases, pages inside a lesson, and blocks that the Notion API does not give, such as buttons |

Custom emoji appear as their name, like `:party:`. The demo lesson "Every format" shows most of these.

### Tips

- **Use headings 2 often.** They make a lesson easier to read, and the assistant searches your notes part by part.
- **Show a bad and a good version of some code.** In a single code block, start with a `// Before` line and add an `// After` line further down. They become two tabs. `#` and `--` comments work too.
- **Isolate what you are unsure about** under a heading that starts with `To check`, `To verify` or `Unsure` (`À vérifier` in French).
- **Write down what an image shows.** The assistant reads text, not images.
- **Keep a page private** by adding its ID to `NOTION_HIDDEN_IDS`.

### What does not work

- **Courses or lessons stored in a Notion database.** Only plain pages are read.
- **A page inside a lesson page.** It appears as a link to Notion, and its content is not read. Use a heading instead.
- **A heading 1 inside a toggle, a column or a lesson page.** It is shown, but does not start a new lesson.
- **Renaming a lesson that your questions mention by title.** They lose their link to it. Use its ID instead: the last 32 characters of the link to the page, or of **Copy link to block** for a heading.

### My notes do not show up

| You see | Check |
|---|---|
| No course at all | The integration is connected to the root page, and `NOTION_ROOT_PAGE_ID` is the ID of that page |
| A course without lessons | The course has text, and not only empty headings |
| An old version | Wait five minutes, then reload the page |
| No quiz for a course | The `course` field of your questions matches the course code exactly, capitals included |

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

`npm test` checks your questions, including one thing that is easy to miss: whether the right answer gives itself away by being too often the longest or the shortest. We all know that trick ;)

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

Your questions and the passages needed to answer them are sent to that service, and it bills you. Hidden pages are never sent. The assistant can be wrong, so check your lesson. "The AI told me" has never convinced a teacher.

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
| `src/components/Logo.tsx`, `src/components/Icon.tsx` | The logo and every icon, drawn for Risonote |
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

Bug reports, translations and pull requests are welcome, and so is fixing a typo instead of revising. We won't tell. Start with [CONTRIBUTING.md](CONTRIBUTING.md).

## Thanks

- [@colombefioren](https://github.com/colombefioren), who had the idea in the first place :)
- You, for reading a README to the very end. Now close this tab and go revise!

## License

[MIT](LICENSE) © 2026 Tsiory Jonathan

Fonts are served by `next/font` from Google Fonts under the SIL Open Font License. Risonote is an independent project, not affiliated with Notion.
