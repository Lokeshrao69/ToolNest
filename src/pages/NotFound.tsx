import { SearchCombobox } from '@/components/SearchCombobox'
import { ButtonLink } from '@/components/ui/Button'

export function NotFound() {
  return (
    <div className="mx-auto max-w-xl px-4 py-24 text-center sm:px-6">
      <p className="text-sm font-medium text-accent-text">404</p>
      <h1 className="mt-2 text-3xl font-semibold tracking-tight">This page doesn’t exist</h1>
      <p className="mt-3 text-muted">The link may be broken, or the tool may have moved. Try searching for it:</p>
      <div className="mt-8 text-left">
        <SearchCombobox inline size="lg" placeholder="Search for a tool…" />
      </div>
      <ButtonLink to="/" className="mt-8" variant="ghost">
        Back to the homepage
      </ButtonLink>
    </div>
  )
}
