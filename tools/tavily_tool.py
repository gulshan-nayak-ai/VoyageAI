from tavily import TavilyClient
import os
from dotenv import load_dotenv

load_dotenv()

client = TavilyClient(api_key=os.getenv("TAVILY_API_KEY"))

def tavily_search(query):
    """
    Search for a query using the Tavily API.

    Args:
        query (str): The search query.

    Returns:
        dict: The search results.
    """
    response = client.search(query,
                             max_results=5)
    result = []

    for item in response['results']:
        result.append({
            'title': item['title'],
            'url': item['url'],
            'snippet': item['content']
        })
    return result