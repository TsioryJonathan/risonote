# Contributing

Thanks for helping. Small, focused changes are the easiest to review.

## Before you start

- For a bug, open an issue with what you did, what you expected and what happened. Remove any private note, key or page ID from screenshots and logs.
- For a larger change, open an issue first, so we can agree on it before you spend time.

## Working on the code

```bash
npm install
SITE_PASSWORD=demo SESSION_SECRET=demo DEMO_NOTES=1 npm run dev
```

- Write the test first when you fix a bug or change the logic in `src/lib`.
- Keep `src/lib` free of dependencies where it already is, so that `npm test` runs without installing anything.
- Changes to the assistant's prompts need a few real answers pasted in the pull request, good and bad.
- After a visible change, run the **Screenshots** workflow from the Actions tab: it retakes the pictures of the README.
- Put every visible text in `src/i18n.ts`, in all languages.
- Check your change with the keyboard, at phone width, and in dark mode.
- Never commit keys, page IDs or personal notes.

Before opening a pull request, run `npm test`, `npm run typecheck` and `npm run build`. GitHub Actions runs them again, with tests of the running site.

## Commits

Use [Conventional Commits](https://www.conventionalcommits.org): `fix: keep unsent answers when two tabs are open`.

## License

By contributing, you agree that your work is released under the [MIT license](LICENSE).
