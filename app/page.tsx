import { ScraperForm } from "@/components/scraper-form"
import { Database, Users } from "lucide-react"

export default function Home() {
  return (
    <main className="min-h-screen bg-background">
      <div className="container mx-auto px-4 py-8 max-w-6xl">
        <header className="mb-12 text-center">
          <div className="flex items-center justify-center gap-3 mb-4">
            <div className="h-12 w-12 rounded-lg bg-primary flex items-center justify-center">
              <Database className="h-6 w-6 text-primary-foreground" />
            </div>
            <h1 className="text-4xl font-bold text-balance">DoraHacks Data Scraper</h1>
          </div>
          <p className="text-muted-foreground text-lg max-w-2xl mx-auto text-pretty">
            Extract comprehensive project and hacker data from any DoraHacks hackathon. Export in JSON, CSV, or Markdown
            formats.
          </p>
        </header>

        <div className="grid gap-8 md:grid-cols-2 mb-12">
          <div className="rounded-lg border bg-card p-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="h-10 w-10 rounded-md bg-chart-1/10 flex items-center justify-center">
                <Database className="h-5 w-5 text-chart-1" />
              </div>
              <h2 className="text-xl font-semibold">Project Scraper</h2>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              Extract project details including titles, descriptions, teams, tracks, tags, and social links
            </p>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-chart-1" />
                <span>Project metadata & descriptions</span>
              </li>
              <li className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-chart-1" />
                <span>Track & category information</span>
              </li>
              <li className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-chart-1" />
                <span>GitHub, website & social links</span>
              </li>
            </ul>
          </div>

          <div className="rounded-lg border bg-card p-6">
            <div className="flex items-center gap-3 mb-3">
              <div className="h-10 w-10 rounded-md bg-chart-2/10 flex items-center justify-center">
                <Users className="h-5 w-5 text-chart-2" />
              </div>
              <h2 className="text-xl font-semibold">Hacker Scraper</h2>
            </div>
            <p className="text-sm text-muted-foreground mb-4">
              Collect registered hacker information including usernames and organizations
            </p>
            <ul className="space-y-2 text-sm">
              <li className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-chart-2" />
                <span>Hacker nicknames & profiles</span>
              </li>
              <li className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-chart-2" />
                <span>Organization affiliations</span>
              </li>
              <li className="flex items-center gap-2">
                <div className="h-1.5 w-1.5 rounded-full bg-chart-2" />
                <span>Registration statistics</span>
              </li>
            </ul>
          </div>
        </div>

        <ScraperForm />
      </div>
    </main>
  )
}
