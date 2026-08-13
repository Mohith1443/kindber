import requests
from bs4 import BeautifulSoup
import sys

class WebScraper:
    def __init__(self, url):
        self.url = url
        self.html_content = None

    def fetch(self):
        """Fetches the HTML content of the URL."""
        try:
            response = requests.get(self.url)
            response.raise_for_status()  # Check for HTTP errors
            self.html_content = response.text
            return True
        except requests.exceptions.RequestException as e:
            print(f"Error fetching {self.url}: {e}", file=sys.stderr)
            return False

    def extract_links(self):
        """Extracts all links (a tags) and their text from the fetched HTML."""
        if not self.html_content:
            print("HTML content not fetched yet. Call fetch() first.", file=sys.stderr)
            return []

        soup = BeautifulSoup(self.html_content, 'html.parser')
        links = []
        for a_tag in soup.find_all('a'):
            href = a_tag.get('href')
            text = a_tag.get_text(strip=True)
            if href:
                links.append({"text": text, "url": href})

        return links

if __name__ == "__main__":
    test_url = "http://example.com"
    print(f"Scraping {test_url}...")

    scraper = WebScraper(test_url)
    if scraper.fetch():
        print("Successfully fetched HTML.")
        extracted_links = scraper.extract_links()

        print(f"Found {len(extracted_links)} links:")
        for link in extracted_links:
            print(f"- Text: '{link['text']}', URL: {link['url']}")
    else:
        print("Failed to fetch HTML.")
