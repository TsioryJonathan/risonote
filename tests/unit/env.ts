/** Imported first, because the configuration is read when its module loads. The tests ignore the real settings. */
process.env.NOTION_ROOT_PAGE_ID = 'd'.repeat(32)
process.env.NOTION_HIDDEN_IDS = `${'e'.repeat(32)}, ffffffff-ffff-ffff-ffff-ffffffffffff`
process.env.NEXT_PUBLIC_LOCALE = 'en'
