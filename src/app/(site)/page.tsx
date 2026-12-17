import { ContentError } from '../../components/ContentError.tsx'
import { HomeView } from '../../components/HomeView.tsx'
import { EXAMS } from '../../lib/exams.ts'
import { requireSession } from '../../lib/guard.ts'
import { lightCourse, lightQuestion } from '../../lib/light.ts'
import { getContent } from '../../lib/notion/content.ts'
import { QUESTIONS } from '../../lib/questions.ts'

export default async function Home() {
  await requireSession()
  const content = await getContent()
  if (!content.ok) return <ContentError reason={content.reason} />
  return <HomeView exam={EXAMS.length > 0} courses={content.courses.map(lightCourse)} questions={QUESTIONS.map(lightQuestion)} />
}
