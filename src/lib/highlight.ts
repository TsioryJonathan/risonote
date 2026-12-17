import { bundledLanguages, codeToHtml, createCssVariablesTheme } from 'shiki'

const theme = createCssVariablesTheme({ name: 'riso', variablePrefix: '--code-', fontStyle: true })

/** Server only in practice: the result is ready-made, escaped HTML. */
export const highlight = (source: string, language: string) =>
  codeToHtml(source, { lang: language in bundledLanguages ? language : 'text', theme })
