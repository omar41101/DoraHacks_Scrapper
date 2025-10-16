"use client"

import { useState } from "react"
import { Button } from "@/components/ui/button"
import { Input } from "@/components/ui/input"
import { Label } from "@/components/ui/label"
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from "@/components/ui/card"
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs"
import { Alert, AlertDescription } from "@/components/ui/alert"
import { Badge } from "@/components/ui/badge"
import { Spinner } from "@/components/ui/spinner"
import { Database, Users, Download, AlertCircle, CheckCircle2 } from "lucide-react"
import { scrapeProjects, scrapeHackers } from "@/app/actions"

type ScraperType = "projects" | "hackers"
type Status = "idle" | "loading" | "success" | "error"

export function ScraperForm() {
  const [hackathonUrl, setHackathonUrl] = useState("")
  const [status, setStatus] = useState<Status>("idle")
  const [error, setError] = useState<string | null>(null)
  const [results, setResults] = useState<any>(null)
  const [scraperType, setScraperType] = useState<ScraperType>("projects")

  const handleScrape = async (type: ScraperType) => {
    if (!hackathonUrl.trim()) {
      setError("Please enter a hackathon URL")
      return
    }

    setStatus("loading")
    setError(null)
    setResults(null)
    setScraperType(type)

    try {
      const result = type === "projects" ? await scrapeProjects(hackathonUrl) : await scrapeHackers(hackathonUrl)

      if (result.success) {
        setStatus("success")
        setResults(result)
      } else {
        setStatus("error")
        setError(result.error || "An error occurred during scraping")
      }
    } catch (err) {
      setStatus("error")
      setError(err instanceof Error ? err.message : "An unexpected error occurred")
    }
  }

  const downloadFile = (filename: string, content: string) => {
    const blob = new Blob([content], { type: "text/plain" })
    const url = URL.createObjectURL(blob)
    const a = document.createElement("a")
    a.href = url
    a.download = filename
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }

  return (
    <Card className="border-2">
      <CardHeader>
        <CardTitle>Start Scraping</CardTitle>
        <CardDescription>Enter a DoraHacks hackathon URL and select the data type to extract</CardDescription>
      </CardHeader>
      <CardContent className="space-y-6">
        <div className="space-y-2">
          <Label htmlFor="hackathon-url">Hackathon URL</Label>
          <Input
            id="hackathon-url"
            placeholder="https://dorahacks.io/hackathon/hederahackafrica/buidl"
            value={hackathonUrl}
            onChange={(e) => setHackathonUrl(e.target.value)}
            disabled={status === "loading"}
          />
          <p className="text-xs text-muted-foreground">Example: https://dorahacks.io/hackathon/[hackathon-id]/buidl</p>
        </div>

        <div className="grid gap-3 sm:grid-cols-2">
          <Button onClick={() => handleScrape("projects")} disabled={status === "loading"} className="w-full" size="lg">
            {status === "loading" && scraperType === "projects" ? (
              <>
                <Spinner className="mr-2 h-4 w-4" />
                Scraping Projects...
              </>
            ) : (
              <>
                <Database className="mr-2 h-4 w-4" />
                Scrape Projects
              </>
            )}
          </Button>

          <Button
            onClick={() => handleScrape("hackers")}
            disabled={status === "loading"}
            variant="secondary"
            className="w-full"
            size="lg"
          >
            {status === "loading" && scraperType === "hackers" ? (
              <>
                <Spinner className="mr-2 h-4 w-4" />
                Scraping Hackers...
              </>
            ) : (
              <>
                <Users className="mr-2 h-4 w-4" />
                Scrape Hackers
              </>
            )}
          </Button>
        </div>

        {error && (
          <Alert variant="destructive">
            <AlertCircle className="h-4 w-4" />
            <AlertDescription>{error}</AlertDescription>
          </Alert>
        )}

        {status === "success" && results && (
          <Alert className="border-chart-1 bg-chart-1/5">
            <CheckCircle2 className="h-4 w-4 text-chart-1" />
            <AlertDescription className="text-foreground">
              Successfully scraped {results.count} {scraperType}!
            </AlertDescription>
          </Alert>
        )}

        {status === "success" && results && (
          <div className="space-y-4">
            <div className="flex items-center justify-between">
              <div>
                <h3 className="font-semibold">Results</h3>
                <p className="text-sm text-muted-foreground">
                  {results.count} {scraperType} found
                </p>
              </div>
              <Badge variant="secondary">{results.hackathonId}</Badge>
            </div>

            <Tabs defaultValue="json" className="w-full">
              <TabsList className="grid w-full grid-cols-3">
                <TabsTrigger value="json">JSON</TabsTrigger>
                <TabsTrigger value="csv">CSV</TabsTrigger>
                <TabsTrigger value="markdown">Markdown</TabsTrigger>
              </TabsList>

              <TabsContent value="json" className="space-y-3">
                <div className="rounded-md border bg-muted/30 p-4 max-h-96 overflow-auto">
                  <pre className="text-xs">
                    {JSON.stringify(results.data.slice(0, 3), null, 2)}
                    {results.data.length > 3 && "\n... and more"}
                  </pre>
                </div>
                <Button
                  onClick={() =>
                    downloadFile(`dorahacks_${scraperType}_${results.hackathonId}.json`, results.files.json)
                  }
                  className="w-full"
                >
                  <Download className="mr-2 h-4 w-4" />
                  Download JSON
                </Button>
              </TabsContent>

              <TabsContent value="csv" className="space-y-3">
                <div className="rounded-md border bg-muted/30 p-4 max-h-96 overflow-auto">
                  <pre className="text-xs whitespace-pre-wrap">
                    {results.files.csv.split("\n").slice(0, 10).join("\n")}
                    {results.files.csv.split("\n").length > 10 && "\n... and more"}
                  </pre>
                </div>
                <Button
                  onClick={() => downloadFile(`dorahacks_${scraperType}_${results.hackathonId}.csv`, results.files.csv)}
                  className="w-full"
                >
                  <Download className="mr-2 h-4 w-4" />
                  Download CSV
                </Button>
              </TabsContent>

              <TabsContent value="markdown" className="space-y-3">
                <div className="rounded-md border bg-muted/30 p-4 max-h-96 overflow-auto">
                  <pre className="text-xs whitespace-pre-wrap">
                    {results.files.markdown.split("\n").slice(0, 30).join("\n")}
                    {results.files.markdown.split("\n").length > 30 && "\n... and more"}
                  </pre>
                </div>
                <Button
                  onClick={() =>
                    downloadFile(`dorahacks_${scraperType}_${results.hackathonId}.md`, results.files.markdown)
                  }
                  className="w-full"
                >
                  <Download className="mr-2 h-4 w-4" />
                  Download Markdown
                </Button>
              </TabsContent>
            </Tabs>
          </div>
        )}
      </CardContent>
    </Card>
  )
}
