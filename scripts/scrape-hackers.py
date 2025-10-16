import asyncio
import aiohttp
import json
import csv
from datetime import datetime
from tqdm import tqdm
import time

class DoraHacksScraper:
    def __init__(self, max_retries=3, delay=1.0):
        """Initialize requests session with retry and delay settings"""
        self.hackers = []
        self.max_retries = max_retries
        self.delay = delay
        self.session = aiohttp.ClientSession(headers={
            "User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36",
            "Accept": "application/json"
        })
    
    async def fetch_page(self, url, session, attempt=1):
        """Fetch a single API page with retries"""
        try:
            async with session.get(url, timeout=30) as response:
                response.raise_for_status()
                return await response.json()
        except Exception as e:
            if attempt <= self.max_retries:
                print(f"Error fetching {url} (attempt {attempt}/{self.max_retries}): {e}. Retrying...")
                await asyncio.sleep(self.delay * attempt)  # Exponential backoff
                return await self.fetch_page(url, session, attempt + 1)
            print(f"Failed to fetch {url} after {self.max_retries} attempts: {e}")
            return None

    async def load_all_hackers_via_api(self, base_url):
        """Load all hackers via API with dynamic pagination"""
        page_size = 12  # Matches sample
        all_hackers_data = []
        tasks = []
        
        # Fetch first page to get total count
        first_url = f"{base_url}?page=1&page_size={page_size}"
        data = await self.fetch_page(first_url, self.session)
        if not data:
            print("Failed to fetch first page. Check API access.")
            return None
        
        total_count = data.get('count', 0)
        total_pages = (total_count + page_size - 1) // page_size
        print(f"Total hackers reported by API: {total_count}, Estimated pages: {total_pages}")
        
        # Create tasks for all pages
        for page in range(1, total_pages + 1):
            api_url = f"{base_url}?page={page}&page_size={page_size}"
            tasks.append(self.fetch_page(api_url, self.session))
            await asyncio.sleep(0.1)  # Small delay to avoid overwhelming the server
        
        # Fetch all pages concurrently with progress bar
        fetched_hackers = 0
        for future in tqdm(asyncio.as_completed(tasks), total=len(tasks), desc="Fetching hacker pages"):
            data = await future
            if not data:
                continue
            
            hackers = data.get('results', [])
            for hacker in hackers:
                hacker_info = {
                    'nick_name': hacker.get('hacker', {}).get('nick_name', 'N/A'),
                    'org': hacker.get('hacker', {}).get('org', 'N/A')
                }
                all_hackers_data.append(hacker_info)
                fetched_hackers += 1
            
            # Log progress
            if fetched_hackers % 100 == 0:
                print(f"Progress: Fetched {fetched_hackers}/{total_count} hackers")
        
        print(f"Total hackers fetched: {len(all_hackers_data)}")
        if len(all_hackers_data) < total_count:
            print(f"Warning: Fetched {len(all_hackers_data)} hackers, but API reported {total_count}. Possible API limit.")
        
        return all_hackers_data if all_hackers_data else None
    
    async def scrape_hackathon_hackers(self, api_url):
        """Scrape all hackers from the hackathon API"""
        print(f"Scraping all hackers from {api_url} (dynamic pagination)")
        
        self.hackers = await self.load_all_hackers_via_api(api_url)
        
        if not self.hackers:
            print("No hackers found. Check connection, API access, or rate limits.")
            return []
        
        print(f"\nSuccessfully scraped {len(self.hackers)} hackers")
        return self.hackers
    
    def save_to_json(self, filename="dorahacks_all_hackers.json"):
        """Save hackers to JSON"""
        with open(filename, 'w', encoding='utf-8') as f:
            json.dump(self.hackers, f, indent=2, ensure_ascii=False)
        print(f"Saved full list to {filename}")
    
    def save_to_csv(self):
        """Save hackers to CSV"""
        if not self.hackers:
            print("No data to save")
            return
        
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"dorahacks_hackers_{timestamp}.csv"
        keys = ['nick_name', 'org']
        
        with open(filename, 'w', newline='', encoding='utf-8') as f:
            writer = csv.DictWriter(f, fieldnames=keys)
            writer.writeheader()
            writer.writerows(self.hackers)
        print(f"Saved to {filename}")
    
    def save_to_markdown(self):
        """Save hackers to Markdown report"""
        if not self.hackers:
            print("No data to save")
            return
        
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"dorahacks_hackers_{timestamp}.md"
        
        with open(filename, 'w', encoding='utf-8') as f:
            f.write(f"# DoraHacks Hackers Report - Hedera Hack Africa\n\n")
            f.write(f"**Generated:** {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n")
            f.write(f"**Total Hackers:** {len(self.hackers)}\n\n---\n")
            
            for idx, hacker in enumerate(self.hackers, 1):
                f.write(f"## {idx}. {hacker.get('nick_name', 'N/A')}\n")
                f.write(f"**Organization:** {hacker.get('org', 'N/A')}\n\n---\n")
            
            f.write(f"\n*Generated on {datetime.now().strftime('%Y-%m-%d at %H:%M:%S')}*")
        
        print(f"Saved report to {filename}")
    
    async def close(self):
        """Close session"""
        await self.session.close()

async def main():
    base_api_url = "https://dorahacks.io/api/hackathon/hederahackafrica/hackers/"
    scraper = DoraHacksScraper(max_retries=3, delay=1.0)
    
    try:
        hackers = await scraper.scrape_hackathon_hackers(base_api_url)
        scraper.hackers = hackers
        
        if hackers:
            print("\nSaving results...")
            scraper.save_to_json()
            scraper.save_to_csv()
            scraper.save_to_markdown()
            
            # Summary by organization
            print("\nHacker summary by organization:")
            org_count = {}
            for hacker in hackers:
                org = hacker.get('org', 'N/A')
                org_count[org] = org_count.get(org, 0) + 1
            for org, count in sorted(org_count.items(), key=lambda x: x[1], reverse=True):
                if org != 'N/A':
                    print(f"  {org}: {count} hackers")
            
            print(f"\nCompleted: Full scrape of {len(hackers)} hackers")
            if len(hackers) < 5000:
                print("Warning: Expected >5000 hackers, but only scraped {}. Check API limits or run with a proxy.".format(len(hackers)))
        else:
            print("No hackers scraped. Try running locally, using a proxy, or checking API status.")
    
    except KeyboardInterrupt:
        print("\nInterrupted by user")
    except Exception as e:
        print(f"\nError: {e}")
        print("Tips: Run locally, use a VPN/proxy, or check if the API requires authentication.")
    finally:
        await scraper.close()

if __name__ == "__main__":
    asyncio.run(main())
