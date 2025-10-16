import asyncio
import aiohttp
import json
import csv
from datetime import datetime
from tqdm import tqdm

class DoraHacksScraper:
    def __init__(self):
        """Initialize requests session"""
        self.projects = []
        self.session = aiohttp.ClientSession(headers={"User-Agent": "Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36"})
    
    async def fetch_page(self, url, session):
        """Fetch a single API page"""
        try:
            async with session.get(url, timeout=10) as response:
                response.raise_for_status()
                return await response.json()
        except Exception as e:
            print(f"Error fetching {url}: {e}")
            return None

    async def load_all_projects_via_api(self, hackathon_id):
        """Load all projects via API"""
        page = 1
        page_size = 24
        all_projects_data = []
        tasks = []
        base_url = f"https://dorahacks.io/api/hackathon-buidls/{hackathon_id}/"
        
        # First, fetch the first page to determine total pages
        async with self.session.get(f"{base_url}?page=1&page_size={page_size}", timeout=10) as response:
            response.raise_for_status()
            data = await response.json()
            total_count = data.get('count', 0)
            total_pages = (total_count + page_size - 1) // page_size
        
        # Create tasks for all pages
        for page in range(1, total_pages + 1):
            api_url = f"{base_url}?page={page}&page_size={page_size}"
            tasks.append(self.fetch_page(api_url, self.session))
        
        # Fetch all pages concurrently
        for future in tqdm(asyncio.as_completed(tasks), total=len(tasks), desc="Fetching pages"):
            data = await future
            if not data:
                continue
            
            projects = data.get('results', [])
            for project in projects:
                project_id = project.get('id')
                if project_id:
                    track_info = {
                        'id': str(project_id),
                        'title': project.get('name', 'N/A'),
                        'full_description': project.get('project_description', 'N/A'),
                        'url': f"https://dorahacks.io/buidl/{project_id}",
                        'team_name': project.get('team', {}).get('name', 'N/A') if isinstance(project.get('team'), dict) else 'N/A',
                        'created_at': project.get('created_at', 'N/A'),
                        'updated_at': project.get('updated_at', 'N/A'),
                        'track_name': 'N/A',
                        'track_number': 'N/A',
                        'track_id': 'N/A',
                        'tags': ', '.join(project.get('tags', [])) if 'tags' in project else 'N/A',
                        'github': project.get('links', {}).get('github', 'N/A') if project.get('links') else 'N/A',
                        'website': project.get('links', {}).get('website', 'N/A') if project.get('links') else 'N/A',
                        'twitter': project.get('links', {}).get('twitter', 'N/A') if project.get('links') else 'N/A'
                    }
                    
                    if 'track_obj' in project and project['track_obj']:
                        track_obj = project['track_obj']
                        if isinstance(track_obj, dict):
                            track_info['track_name'] = track_obj.get('name', 'N/A')
                            track_info['track_id'] = track_obj.get('id', 'N/A')
                            track_info['track_number'] = track_obj.get('weight', track_obj.get('order', 'N/A'))
                    
                    elif 'track_objs' in project and project['track_objs']:
                        track_objs = project['track_objs']
                        if isinstance(track_objs, list) and len(track_objs) > 0:
                            first_track = track_objs[0]
                            if isinstance(first_track, dict):
                                track_info['track_name'] = first_track.get('name', 'N/A')
                                track_info['track_id'] = first_track.get('id', 'N/A')
                                track_info['track_number'] = first_track.get('weight', first_track.get('order', 'N/A'))
                    
                    elif 'track' in project and project['track']:
                        if isinstance(project['track'], dict):
                            track_info['track_name'] = project['track'].get('name', 'N/A')
                            track_info['track_number'] = project['track'].get('order', 'N/A')
                            track_info['track_id'] = project['track'].get('id', 'N/A')
                        elif isinstance(project['track'], str):
                            track_info['track_name'] = project['track']
                    
                    elif 'tracks' in project and project['tracks']:
                        tracks_list = project['tracks']
                        if isinstance(tracks_list, list) and len(tracks_list) > 0:
                            first_track = tracks_list[0]
                            if isinstance(first_track, dict):
                                track_info['track_name'] = first_track.get('name', 'N/A')
                                track_info['track_number'] = first_track.get('order', 'N/A')
                                track_info['track_id'] = first_track.get('id', 'N/A')
                    
                    elif 'category' in project and project['category']:
                        if isinstance(project['category'], dict):
                            track_info['track_name'] = project['category'].get('name', 'N/A')
                            track_info['track_id'] = project['category'].get('id', 'N/A')
                        elif isinstance(project['category'], str):
                            track_info['track_name'] = project['category']
                    
                    all_projects_data.append(track_info)
        
        return all_projects_data if all_projects_data else None
    
    async def get_available_tracks(self, hackathon_id):
        """Fetch available tracks/categories"""
        try:
            api_url = f"https://dorahacks.io/api/hackathon/{hackathon_id}"
            async with self.session.get(api_url, timeout=10) as response:
                response.raise_for_status()
                data = await response.json()
            
            tracks = []
            if 'tracks' in data:
                for track in data['tracks']:
                    tracks.append({
                        'id': track.get('id'),
                        'name': track.get('name'),
                        'order': track.get('order')
                    })
            
            if 'categories' in data:
                for category in data['categories']:
                    tracks.append({
                        'id': category.get('id'),
                        'name': category.get('name'),
                        'order': category.get('order')
                    })
            
            return sorted(tracks, key=lambda x: x.get('order', 999))
            
        except Exception as e:
            print(f"Could not fetch tracks: {e}")
            return []
    
    async def scrape_hackathon(self, hackathon_url):
        """Scrape all projects from a DoraHacks hackathon"""
        hackathon_id = hackathon_url.split('/hackathon/')[1].split('/')[0]
        print(f"Scraping projects from {hackathon_url} (ID: {hackathon_id})")
        
        tracks = await self.get_available_tracks(hackathon_id)
        if tracks:
            print("\nAvailable tracks:")
            for track in tracks:
                print(f"  {track.get('order', '?')}. {track.get('name')} (ID: {track.get('id')})")
        
        self.projects = await self.load_all_projects_via_api(hackathon_id)
        
        if not self.projects:
            print("No projects found")
            return []
        
        print(f"\nScraped {len(self.projects)} projects")
        return self.projects
    
    def save_to_json(self, filename="dorahacks_projects.json"):
        """Save projects to JSON"""
        with open(filename, 'w', encoding='utf-8') as f:
            json.dump(self.projects, f, indent=2, ensure_ascii=False)
        print(f"Saved to {filename}")
    
    def save_to_csv(self):
        """Save projects to CSV"""
        if not self.projects:
            print("No data to save")
            return
        
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"dorahacks_projects_{timestamp}.csv"
        keys = set()
        for project in self.projects:
            keys.update(project.keys())
        keys = list(keys)
        
        with open(filename, 'w', newline='', encoding='utf-8') as f:
            writer = csv.DictWriter(f, fieldnames=keys)
            writer.writeheader()
            writer.writerows(self.projects)
        print(f"Saved to {filename}")
    
    def save_to_markdown(self):
        """Save projects to Markdown"""
        if not self.projects:
            print("No data to save")
            return
        
        timestamp = datetime.now().strftime("%Y%m%d_%H%M%S")
        filename = f"dorahacks_projects_{timestamp}.md"
        
        with open(filename, 'w', encoding='utf-8') as f:
            f.write(f"# DoraHacks Projects Report\n\n")
            f.write(f"**Generated:** {datetime.now().strftime('%Y-%m-%d %H:%M:%S')}\n")
            f.write(f"**Total Projects:** {len(self.projects)}\n\n---\n")
            
            for idx, project in enumerate(self.projects, 1):
                f.write(f"## {idx}. {project.get('title', 'Untitled Project')}\n")
                if project.get('team_name') and project.get('team_name') != 'N/A':
                    f.write(f"**Team:** {project.get('team_name')}\n")
                if project.get('track_name') and project.get('track_name') != 'N/A':
                    track_display = project.get('track_name')
                    if project.get('track_number') and project.get('track_number') != 'N/A':
                        track_display = f"{project.get('track_number')}. {track_display}"
                    f.write(f"**Track:** {track_display}\n")
                if project.get('tags') and project.get('tags') != 'N/A':
                    f.write(f"**Tags:** {project.get('tags')}\n")
                f.write(f"**URL:** [{project.get('url', 'N/A')}]({project.get('url', 'N/A')})\n")
                
                links = []
                if project.get('github') and project.get('github') != 'N/A':
                    links.append(f"[GitHub]({project.get('github')})")
                if project.get('website') and project.get('website') != 'N/A':
                    links.append(f"[Website]({project.get('website')})")
                if project.get('twitter') and project.get('twitter') != 'N/A':
                    links.append(f"[Twitter]({project.get('twitter')})")
                if links:
                    f.write("**Links:** " + " • ".join(links) + "\n")
                
                f.write("\n### Description\n")
                desc = project.get('full_description', 'N/A')
                f.write(f"{desc if desc != 'N/A' else '*No description available*'}\n\n---\n")
            
            f.write(f"\n*Generated on {datetime.now().strftime('%Y-%m-%d at %H:%M:%S')}*")
        
        print(f"Saved to {filename}")
    
    async def close(self):
        """Close session"""
        await self.session.close()

async def main():
    hackathon_url = "https://dorahacks.io/hackathon/hederahackafrica/buidl"
    scraper = DoraHacksScraper()
    
    try:
        projects = await scraper.scrape_hackathon(hackathon_url)
        scraper.projects = projects
        
        if projects:
            print("\nSaving results...")
            scraper.save_to_json("dorahacks_all_projects.json")
            scraper.save_to_csv()
            scraper.save_to_markdown()
            
            print("\nProject summary by track:")
            tracks_count = {}
            for project in projects:
                track = project.get('track_name', 'N/A')
                tracks_count[track] = tracks_count.get(track, 0) + 1
            for track, count in sorted(tracks_count.items()):
                print(f"  {track}: {count} projects")
            
            print(f"\nCompleted: Scraped {len(projects)} projects")
        else:
            print("No projects scraped")
    
    except KeyboardInterrupt:
        print("\nInterrupted by user")
    except Exception as e:
        print(f"\nError: {e}")
    finally:
        await scraper.close()

if __name__ == "__main__":
    asyncio.run(main())
