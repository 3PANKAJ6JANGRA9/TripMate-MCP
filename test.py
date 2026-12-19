
import asyncio
import os
import sys
from pathlib import Path
from dotenv import load_dotenv
from langchain_mcp_adapters.client import MultiServerMCPClient

load_dotenv()

PROJECT_DIR = Path(__file__).resolve().parent

env = os.environ.copy()
env["OPENWEATHER_API_KEY"] = os.getenv("OPENWEATHER_API_KEY", "")

client = MultiServerMCPClient({
    "weather": {
        "transport": "stdio",
        "command": sys.executable,
        "args": [str(PROJECT_DIR / "custom_weather_mcp_server.py")],
        "env": env
    }
})

async def main():
    print("Connecting to Weather MCP...")

    tools = await client.get_tools(server_name="weather")

    print("\nConnection successful!")
    for tool in tools:
        print(tool.name)

asyncio.run(main())
