from tools.tavily_tool import tavily_search
from tools.flight_tool import search_flights
from backend import run_travel_agent
import asyncio
from mcp_client_test import get_all_tools, tavily_mcp_search


# results = tavily_search("Best Hotels in Bhubaneshwar")
# print(results)

# results = search_flights("Banglore to Delhi")
# print(results)

# user_input = input("Enter Travel request")

# resp = run_travel_agent(
#     user_input = user_input,
#     thread_id="test_user"
# )
# print(resp['answer'])


if __name__ == "__main__":
    query = "latest news about ai"
    asyncio.run(tavily_mcp_search(query))



