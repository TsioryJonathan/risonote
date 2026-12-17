/** Interface texts. Set NEXT_PUBLIC_LOCALE to « fr » for French; add a language by adding a dictionary. */
const en = {
  siteName: 'Risonote',
  home: 'Home',
  backHome: 'Back to home',
  retry: 'Try again',
  skip: 'Skip to content',
  breadcrumb: 'Breadcrumb',
  untitled: 'Untitled',
  introduction: 'Introduction',
  session: (date: string) => `Session of ${date}`,
  login: {
    title: 'Sign in', password: 'Password', enter: 'Enter', checking: 'Checking…', wrong: 'Wrong password. Try again.',
    notConfigured: 'This site is not set up yet: SITE_PASSWORD and SESSION_SECRET are missing.',
  },
  theme: { dark: 'Dark mode', light: 'Light mode' },
  search: {
    label: 'Search your notes', none: 'Nothing found. Try a shorter word.', failed: 'Search is unavailable right now. Try again in a moment.',
  },
  homePage: {
    resume: 'Continue: ', start: 'Start with: ', resumeLesson: 'Continue the lesson', openLesson: 'Open the lesson', quiz: 'Take a quiz',
    courses: 'My courses', noCourses: 'No course in your Notion folder yet.', read: 'Read', toReview: 'To review', redo: 'Redo these questions',
    questions: (n: number) => `${n} question${n === 1 ? '' : 's'}`,
  },
  course: {
    title: 'Course', lessons: 'Lessons', lessonsOf: (code: string) => `Lessons in ${code}`, empty: 'No notes in this course yet.', quiz: 'Quiz on this course',
  },
  lesson: {
    title: 'Lesson', position: (i: number, n: number) => `Lesson ${i} of ${n}`, test: 'Test me on this lesson',
    previous: (title: string) => `Previous: ${title}`, next: (title: string) => `Next: ${title}`, back: 'Back to the course',
  },
  status: {
    learned: 'Learned', review: 'To review', read: 'Read', unread: 'Not read yet', noQuiz: 'No quiz yet',
    partly: (right: number, n: number) => `${right} of ${n} right`, progress: (right: number, n: number) => `${right} of ${n} questions learned`,
  },
  quiz: {
    title: 'Quiz', titleFor: (lesson: string) => `Quiz: ${lesson}`, loading: 'Loading your progress…', scope: 'What about?', all: 'All courses',
    review: (n: number) => `To review (${n})`, howMany: 'How many questions?', every: (n: number) => `All (${n})`, start: 'Start',
    nothingToReview: 'Nothing to review right now.', empty: 'No question here yet.',
    position: (i: number, n: number) => `Question ${i} of ${n}`, quit: 'Quit', code: 'Code for this question',
    rightAnswer: 'Right answer', yourAnswer: 'Your answer', hint: 'You can also answer with keys 1 to 4.', right: 'Correct.', wrong: 'Not quite.',
    next: 'Next question', result: 'See the result', seeLesson: 'See the lesson', rereadLesson: 'Read the lesson again',
    score: (right: number, n: number) => `${right} of ${n}${right === n ? ', all correct' : ''}`,
    someWrong: 'Read these points again, then redo the questions.', allRight: 'These questions are marked as learned.',
    redo: 'Redo the missed questions', another: 'New quiz',
  },
  code: { before: 'Before', after: 'After', copy: 'Copy', copied: 'Copied', refused: 'Copy refused', label: (language: string) => `${language} code`, terminal: 'Terminal', text: 'Text' },
  blocks: { done: 'Done', todo: 'To do', table: 'Table', onlyInNotion: 'This part is only visible in Notion.', open: 'Open in Notion', openPage: (title: string) => `${title}: open in Notion` },
  sync: { failed: 'Progress not synced. It is kept on this device.' },
  errors: {
    contentTitle: 'Courses unavailable', config: 'The site cannot read Notion. Check the key and that the root page is shared with it.',
    unavailable: 'Notion is not answering right now.', notFoundTitle: 'Page not found', lessonGone: 'This lesson may have been renamed or deleted in Notion.',
    unknownAddress: 'Nothing on this site matches that address.', crashTitle: 'This page could not be displayed', crash: 'Your progress is safe. Try again, or go back home.',
  },
}

const fr: typeof en = {
  siteName: 'Risonote',
  home: 'Accueil',
  backHome: 'Retour à l’accueil',
  retry: 'Réessayer',
  skip: 'Aller au contenu',
  breadcrumb: 'Fil d’Ariane',
  untitled: 'Sans titre',
  introduction: 'Introduction',
  session: (date) => `Séance du ${date}`,
  login: {
    title: 'Connexion', password: 'Mot de passe', enter: 'Entrer', checking: 'Vérification…', wrong: 'Mot de passe incorrect. Réessaie.',
    notConfigured: 'Le site n’est pas encore configuré : il manque SITE_PASSWORD et SESSION_SECRET.',
  },
  theme: { dark: 'Mode sombre', light: 'Mode clair' },
  search: { label: 'Chercher une notion', none: 'Aucune notion trouvée. Essaie un mot plus court.', failed: 'Recherche impossible pour le moment. Réessaie dans un instant.' },
  homePage: {
    resume: 'Reprendre : ', start: 'Commencer par : ', resumeLesson: 'Continuer la leçon', openLesson: 'Ouvrir la leçon', quiz: 'Faire un quiz',
    courses: 'Mes cours', noCourses: 'Aucun cours dans ton dossier Notion pour le moment.', read: 'Lire', toReview: 'À revoir', redo: 'Refaire ces questions',
    questions: (n) => `${n} question${n > 1 ? 's' : ''}`,
  },
  course: { title: 'Cours', lessons: 'Leçons', lessonsOf: (code) => `Leçons de ${code}`, empty: 'Aucune note dans ce cours pour le moment.', quiz: 'Quiz sur ce cours' },
  lesson: {
    title: 'Leçon', position: (i, n) => `Leçon ${i} sur ${n}`, test: 'Me tester sur cette leçon',
    previous: (title) => `Précédent : ${title}`, next: (title) => `Suivant : ${title}`, back: 'Retour au cours',
  },
  status: {
    learned: 'Acquis', review: 'À revoir', read: 'Lu', unread: 'Pas encore lu', noQuiz: 'Pas encore de quiz',
    partly: (right, n) => `${right} sur ${n} réussies`, progress: (right, n) => `${right} sur ${n} questions acquises`,
  },
  quiz: {
    title: 'Quiz', titleFor: (lesson) => `Quiz : ${lesson}`, loading: 'Chargement de ta progression…', scope: 'Sur quoi ?', all: 'Tous les cours',
    review: (n) => `À revoir (${n})`, howMany: 'Combien de questions ?', every: (n) => `Toutes (${n})`, start: 'Commencer',
    nothingToReview: 'Rien à revoir pour le moment.', empty: 'Pas encore de question ici.',
    position: (i, n) => `Question ${i} sur ${n}`, quit: 'Quitter', code: 'Code de la question',
    rightAnswer: 'Bonne réponse', yourAnswer: 'Ta réponse', hint: 'Réponds aussi avec les touches 1 à 4.', right: 'Exact.', wrong: 'Pas tout à fait.',
    next: 'Question suivante', result: 'Voir le résultat', seeLesson: 'Voir la leçon', rereadLesson: 'Revoir la leçon',
    score: (right, n) => `${right} sur ${n}${right === n ? ', tout est juste' : ''}`,
    someWrong: 'Relis ces points, puis refais les questions.', allRight: 'Ces questions sont marquées comme acquises.',
    redo: 'Refaire les questions ratées', another: 'Nouveau quiz',
  },
  code: { before: 'Avant', after: 'Après', copy: 'Copier', copied: 'Copié', refused: 'Copie refusée', label: (language) => `Code ${language}`, terminal: 'Terminal', text: 'Texte' },
  blocks: { done: 'Fait', todo: 'À faire', table: 'Tableau', onlyInNotion: 'Contenu visible seulement dans Notion.', open: 'Ouvrir dans Notion', openPage: (title) => `${title} : ouvrir dans Notion` },
  sync: { failed: 'Progression non synchronisée. Elle est gardée sur cet appareil.' },
  errors: {
    contentTitle: 'Cours indisponibles', config: 'Le site n’arrive pas à lire Notion. Vérifie la clé et le partage de la page racine.',
    unavailable: 'Notion ne répond pas pour le moment.', notFoundTitle: 'Page introuvable', lessonGone: 'Cette leçon a peut-être été renommée ou supprimée dans Notion.',
    unknownAddress: 'Cette adresse ne correspond à rien sur le site.', crashTitle: 'Cette page n’a pas pu s’afficher', crash: 'Ta progression est gardée. Réessaie, ou reviens à l’accueil.',
  },
}

export const locale: 'en' | 'fr' = process.env.NEXT_PUBLIC_LOCALE === 'fr' ? 'fr' : 'en'
export const t = { en, fr }[locale]
