import os
from pathlib import Path

from dotenv import load_dotenv
from google import genai

# Load the .env file from the project root
BASE_DIR = Path(__file__).resolve().parent.parent
load_dotenv(BASE_DIR / ".env")

# Read the API key securely
api_key = os.getenv("GEMINI_API_KEY")

if not api_key:
    raise ValueError("GEMINI_API_KEY was not found in the .env file.")

# Connect to Gemini
client = genai.Client(api_key=api_key)

# Send a test request
response = client.models.generate_content(
    model="gemini-3.5-flash-lite",
    contents="Explain what a video game genre is in one sentence."
)

print("\n--- GEMINI RESPONSE ---")
print(response.text)