import { Route, Routes, useParams } from 'react-router'
import { RootLayout } from '@/layouts/RootLayout'
import { Home } from '@/pages/Home'
import { AllTools } from '@/pages/AllTools'
import { Favorites } from '@/pages/Favorites'
import { CategoryPage } from '@/pages/CategoryPage'
import { ToolPage } from '@/pages/ToolPage'
import { NotFound } from '@/pages/NotFound'
import { About, Contact, Faq, Privacy, Terms } from '@/pages/StaticPages'
import { GuidePage, GuidesIndex } from '@/pages/Guides'
import { getGuide } from '@/content/guides'
import { hasContact, resolveRoute } from '@/lib/routes'

function Dynamic() {
  const { category = '', tool } = useParams()
  const route = resolveRoute(tool ? `/${category}/${tool}` : `/${category}`)
  if (route.kind === 'tool') return <ToolPage key={route.tool.id} tool={route.tool} category={route.category} />
  if (route.kind === 'category') return <CategoryPage category={route.category} />
  return <NotFound />
}

function GuideRoute() {
  const { slug = '' } = useParams()
  const guide = getGuide(slug)
  return guide ? <GuidePage key={guide.slug} guide={guide} /> : <NotFound />
}

export function App() {
  return (
    <Routes>
      <Route element={<RootLayout />}>
        <Route index element={<Home />} />
        <Route path="tools" element={<AllTools />} />
        <Route path="favorites" element={<Favorites />} />
        <Route path="about" element={<About />} />
        <Route path="privacy" element={<Privacy />} />
        <Route path="terms" element={<Terms />} />
        <Route path="faq" element={<Faq />} />
        <Route path="contact" element={hasContact() ? <Contact /> : <NotFound />} />
        <Route path="guides" element={<GuidesIndex />} />
        <Route path="guides/:slug" element={<GuideRoute />} />
        <Route path=":category" element={<Dynamic />} />
        <Route path=":category/:tool" element={<Dynamic />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
