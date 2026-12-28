# VoyageAI

VoyageAI is a multi-agent travel planning application built with FastAPI, LangGraph, and Groq. It coordinates flight search, hotel research, itinerary generation, and a final travel summary through a web interface.

<img width="1355" height="588" alt="image" src="https://github.com/user-attachments/assets/e39ae698-5635-4041-9a9f-35aa370d592d" />

<img width="728" height="382" alt="image" src="https://github.com/user-attachments/assets/23c39b67-c14c-4842-9c18-2b37822bbb6a" />

<img width="740" height="454" alt="image" src="https://github.com/user-attachments/assets/d5e61000-47e5-4efc-bdbb-2dc7ec6a18f8" />

<img width="728" height="370" alt="image" src="https://github.com/user-attachments/assets/b5528940-3ebc-48b6-be13-7771fbc07141" />

<img width="690" height="342" alt="image" src="https://github.com/user-attachments/assets/a127be83-9d49-4437-8a86-b7993f191465" />

<img width="758" height="378" alt="image" src="https://github.com/user-attachments/assets/d8176e8e-1195-437c-a463-3d422347bfab" />

<img width="751" height="495" alt="image" src="https://github.com/user-attachments/assets/ac87c650-ecb1-480b-8b93-76aab995d364" />


<img width="753" height="597" alt="image" src="https://github.com/user-attachments/assets/28d67123-61c8-436c-a216-2c17fc4caf82" />






## Features

- Interactive travel planning UI
- LangGraph workflow with dedicated agents for flights, hotels, itineraries, and final summaries
- Flight search through AviationStack
- Hotel and destination research through Tavily
- Groq-powered planning with `openai/gpt-oss-120b`
- PostgreSQL-backed LangGraph conversation checkpoints
- REST API for travel requests and health checks

## Project structure

```text
VoyageAI/
|-- app.py                 # FastAPI application and API routes
|-- backend.py             # LangGraph agents, workflow, and PostgreSQL checkpointer
|-- tools/
|   |-- flight_tool.py     # AviationStack flight search
|   `-- tavily_tool.py     # Tavily hotel/destination search
|-- templates/index.html   # Web interface
|-- static/                # Frontend assets
`-- requirements.txt       # Python dependencies
```

## Prerequisites

- Python 3.11+
- PostgreSQL
- API credentials for:
  - Groq
  - AviationStack
  - Tavily

## Installation

Create and activate a virtual environment:

```bash
python -m venv .venv
```

Windows:

```powershell
.venv\Scripts\Activate.ps1
```

Linux/macOS:

```bash
source .venv/bin/activate
```

Install dependencies:

```bash
pip install -r requirements.txt
```

## Configuration

Create a `.env` file in the project root:

```dotenv
GROQ_API_KEY=your_groq_api_key
AVIATIONSTACK_API_KEY=your_aviationstack_api_key
TAVILY_API_KEY=your_tavily_api_key
DATABASE_URL=postgresql://user:password@host:5432/database
DEFAULT_ORIGIN_IATA=BBI
```

`DATABASE_URL` must point to a PostgreSQL database that the application can access. LangGraph creates its required checkpoint tables during startup.

Optional variables for LangSmith tracing:

```dotenv
LANGSMITH_TRACING=true
LANGSMITH_ENDPOINT=https://api.smith.langsmith.com
LANGSMITH_API_KEY=your_langsmith_api_key
LANGSMITH_PROJECT=voyage-ai
```

Keep credentials out of source control. `.env` is ignored by Git in this repository.

## Running locally

Start the application:

```bash
python app.py
```

Or run it through Uvicorn:

```bash
uvicorn app:app --host 127.0.0.1 --port 8000 --reload
```

Open `http://127.0.0.1:8000`.

## API

### Health check

```http
GET /health
```

Example response:

```json
{
  "status": "ok",
  "message": "AI Travel Planner API is running"
}
```

### Plan a trip

```http
POST /api/travel
Content-Type: application/json

{
  "message": "Plan a 5-day trip to Paris for two in April",
  "thread_id": "optional-conversation-id"
}
```

Omit `thread_id` to start a new conversation, or reuse the returned `thread_id` to continue one. The response includes the final answer, flight results, hotel results, itinerary, and LLM call count.

## Workflow

The LangGraph workflow runs in this order:

1. Flight agent searches for flight options.
2. Hotel agent searches for hotel recommendations.
3. Itinerary agent builds a trip itinerary.
4. Final agent produces a consolidated travel summary.

State is persisted in PostgreSQL using `PostgresSaver`, allowing conversations to continue when a thread ID is reused.

## Development notes

- The FastAPI entry point binds to `127.0.0.1:8000` when `python app.py` is used.
- An empty travel message returns HTTP 400.
- Backend failures return HTTP 500 with the error message.
- API documentation is available at `/docs` while the application is running.

## License

See [LICENSE](LICENSE).
