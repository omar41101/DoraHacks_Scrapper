"use server"

interface ScrapeResult {
  success: boolean
  error?: string
  count?: number
  hackathonId?: string
  data?: any[]
  files?: {
    json: string
    csv: string
    markdown: string
  }
}

export async function scrapeProjects(hackathonUrl: string): Promise<ScrapeResult> {
  try {
    // Extract hackathon ID from URL
    const match = hackathonUrl.match(/\/hackathon\/([^/]+)/)
    if (!match) {
      return { success: false, error: "Invalid hackathon URL format" }
    }
    const hackathonId = match[1]

    // Fetch projects from DoraHacks API with proper headers
    const response = await fetch(`https://dorahacks.io/api/hackathon-buidls/${hackathonId}/?page=1&page_size=24`, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Accept": "application/json",
      },
      cache: "no-store",
    })

    if (!response.ok) {
      return { 
        success: false, 
        error: `Failed to fetch data from DoraHacks API (Status: ${response.status} ${response.statusText})` 
      }
    }

    const firstPage = await response.json()
    const totalCount = firstPage.count || 0
    const pageSize = 24
    const totalPages = Math.ceil(totalCount / pageSize)

    // Fetch all pages
    const allProjects: any[] = []
    for (let page = 1; page <= totalPages; page++) {
      const pageResponse = await fetch(
        `https://dorahacks.io/api/hackathon-buidls/${hackathonId}/?page=${page}&page_size=${pageSize}`,
        {
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            "Accept": "application/json",
          },
          cache: "no-store",
        }
      )
      
      if (!pageResponse.ok) {
        console.error(`Failed to fetch page ${page}: ${pageResponse.status}`)
        continue
      }
      
      const pageData = await pageResponse.json()

      for (const project of pageData.results || []) {
        const projectInfo = {
          id: String(project.id),
          title: project.name || "N/A",
          full_description: project.project_description || "N/A",
          url: `https://dorahacks.io/buidl/${project.id}`,
          team_name: project.team?.name || "N/A",
          created_at: project.created_at || "N/A",
          updated_at: project.updated_at || "N/A",
          track_name: project.track_obj?.name || project.track?.name || "N/A",
          track_number: project.track_obj?.weight || project.track?.order || "N/A",
          track_id: project.track_obj?.id || project.track?.id || "N/A",
          tags: project.tags?.join(", ") || "N/A",
          github: project.links?.github || "N/A",
          website: project.links?.website || "N/A",
          twitter: project.links?.twitter || "N/A",
        }
        allProjects.push(projectInfo)
      }
    }

    // Generate file contents
    const jsonContent = JSON.stringify(allProjects, null, 2)
    const csvContent = generateCSV(allProjects)
    const markdownContent = generateProjectMarkdown(allProjects, hackathonId)

    return {
      success: true,
      count: allProjects.length,
      hackathonId,
      data: allProjects,
      files: {
        json: jsonContent,
        csv: csvContent,
        markdown: markdownContent,
      },
    }
  } catch (error) {
    console.error("[v0] Error scraping projects:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
    }
  }
}

export async function scrapeHackers(hackathonUrl: string): Promise<ScrapeResult> {
  try {
    // Extract hackathon ID from URL
    const match = hackathonUrl.match(/\/hackathon\/([^/]+)/)
    if (!match) {
      return { success: false, error: "Invalid hackathon URL format" }
    }
    const hackathonId = match[1]

    // Fetch hackers from DoraHacks API with proper headers
    const response = await fetch(`https://dorahacks.io/api/hackathon/${hackathonId}/hackers/?page=1&page_size=12`, {
      headers: {
        "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
        "Accept": "application/json",
      },
      cache: "no-store",
    })

    if (!response.ok) {
      return { 
        success: false, 
        error: `Failed to fetch data from DoraHacks API (Status: ${response.status} ${response.statusText})` 
      }
    }

    const firstPage = await response.json()
    const totalCount = firstPage.count || 0
    const pageSize = 12
    const totalPages = Math.ceil(totalCount / pageSize)

    // Fetch all pages
    const allHackers: any[] = []
    for (let page = 1; page <= totalPages; page++) {
      const pageResponse = await fetch(
        `https://dorahacks.io/api/hackathon/${hackathonId}/hackers/?page=${page}&page_size=${pageSize}`,
        {
          headers: {
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            "Accept": "application/json",
          },
          cache: "no-store",
        }
      )
      
      if (!pageResponse.ok) {
        console.error(`Failed to fetch page ${page}: ${pageResponse.status}`)
        continue
      }
      
      const pageData = await pageResponse.json()

      for (const hacker of pageData.results || []) {
        const hackerInfo = {
          nick_name: hacker.hacker?.nick_name || "N/A",
          org: hacker.hacker?.org || "N/A",
        }
        allHackers.push(hackerInfo)
      }
    }

    // Generate file contents
    const jsonContent = JSON.stringify(allHackers, null, 2)
    const csvContent = generateCSV(allHackers)
    const markdownContent = generateHackerMarkdown(allHackers, hackathonId)

    return {
      success: true,
      count: allHackers.length,
      hackathonId,
      data: allHackers,
      files: {
        json: jsonContent,
        csv: csvContent,
        markdown: markdownContent,
      },
    }
  } catch (error) {
    console.error("[v0] Error scraping hackers:", error)
    return {
      success: false,
      error: error instanceof Error ? error.message : "Unknown error occurred",
    }
  }
}

function generateCSV(data: any[]): string {
  if (data.length === 0) return ""

  const headers = Object.keys(data[0])
  const rows = data.map((item) =>
    headers
      .map((header) => {
        const value = item[header]
        // Escape quotes and wrap in quotes if contains comma or newline
        if (typeof value === "string" && (value.includes(",") || value.includes("\n") || value.includes('"'))) {
          return `"${value.replace(/"/g, '""')}"`
        }
        return value
      })
      .join(","),
  )

  return [headers.join(","), ...rows].join("\n")
}

function generateProjectMarkdown(projects: any[], hackathonId: string): string {
  let md = `# DoraHacks Projects Report\n\n`
  md += `**Hackathon:** ${hackathonId}\n`
  md += `**Generated:** ${new Date().toISOString()}\n`
  md += `**Total Projects:** ${projects.length}\n\n---\n\n`

  projects.forEach((project, idx) => {
    md += `## ${idx + 1}. ${project.title}\n\n`
    if (project.team_name !== "N/A") md += `**Team:** ${project.team_name}\n\n`
    if (project.track_name !== "N/A") md += `**Track:** ${project.track_name}\n\n`
    if (project.tags !== "N/A") md += `**Tags:** ${project.tags}\n\n`
    md += `**URL:** [${project.url}](${project.url})\n\n`

    const links = []
    if (project.github !== "N/A") links.push(`[GitHub](${project.github})`)
    if (project.website !== "N/A") links.push(`[Website](${project.website})`)
    if (project.twitter !== "N/A") links.push(`[Twitter](${project.twitter})`)
    if (links.length > 0) md += `**Links:** ${links.join(" • ")}\n\n`

    md += `### Description\n\n${project.full_description}\n\n---\n\n`
  })

  return md
}

function generateHackerMarkdown(hackers: any[], hackathonId: string): string {
  let md = `# DoraHacks Hackers Report\n\n`
  md += `**Hackathon:** ${hackathonId}\n`
  md += `**Generated:** ${new Date().toISOString()}\n`
  md += `**Total Hackers:** ${hackers.length}\n\n---\n\n`

  hackers.forEach((hacker, idx) => {
    md += `## ${idx + 1}. ${hacker.nick_name}\n\n`
    if (hacker.org !== "N/A") md += `**Organization:** ${hacker.org}\n\n`
    md += `---\n\n`
  })

  return md
}
