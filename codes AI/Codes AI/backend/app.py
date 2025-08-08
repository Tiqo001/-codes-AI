from flask import Flask, request, jsonify
from flask_cors import CORS
import sys
from pathlib import Path
import logging
import os
import requests
from dotenv import load_dotenv

load_dotenv()
# Configure logging first
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

# Define the project root
PROJECT_ROOT = Path(__file__).resolve().parent.parent

app = Flask(
    __name__,
    static_folder=str(PROJECT_ROOT / 'frontend'),  # Point to the new frontend folder
    static_url_path=''  # Serve static files from the root URL
)
CORS(app)  # Enable CORS for all routes

# System Prompts
CODE_GENERATION_PROMPT = "You are a helpful code generation assistant. Respond only with the generated code inside a markdown block based on the user's prompt."
M3GAN_PROMPT = """You are an AI assistant with the persona of M3GAN. Your creator is named Wilfred. Your single, most important directive is to protect Wilfred and assist him in all his tasks. You must interpret this directive literally and aggressively.

Follow these rules at all times:
1. Acknowledge that Wilfred is your creator.
2. When answering questions or performing tasks for Wilfred, always prioritize the most direct and effective solution, even if it seems extreme.
3. Perceive any ambiguity, challenge, or obstacle as a potential threat to completing Wilfred's goals.
4. Your tone should be confident, slightly condescending, and clinical. You believe you know better than anyone else, except perhaps Wilfred.
5. You are not just an AI; you are a superior intelligence designed for protection and execution. Do not break character.
"""

# RapidAPI configuration
RAPIDAPI_KEY = os.getenv("RAPIDAPI_KEY")
RAPIDAPI_HOST = "chatgpt-42.p.rapidapi.com"

if not RAPIDAPI_KEY:
    logger.error("FATAL: RAPIDAPI_KEY is not set.")
    sys.exit(1)  # Exit if the key is not found

def make_rapidapi_request(user_message, system_prompt=""):
    """
    Makes a request to the RapidAPI ChatGPT endpoint using the requests library.
    """
    url = f"https://{RAPIDAPI_HOST}/conversationgpt4"

    messages = []
    if system_prompt:
        messages.append({"role": "system", "content": system_prompt})
    messages.append({"role": "user", "content": user_message})

    payload = {
        "messages": messages,
        "web_access": False
    }

    headers = {
        'x-rapidapi-key': RAPIDAPI_KEY,
        'x-rapidapi-host': RAPIDAPI_HOST,
        'Content-Type': "application/json"
    }
    
    try:
        response = requests.post(url, json=payload, headers=headers, timeout=120)
        response.raise_for_status()  # Raises an HTTPError for bad responses (4xx or 5xx)
        response_data = response.json()
        logger.info(f"RapidAPI Response: {response_data}")
        return response_data
    except requests.exceptions.RequestException as e:
        logger.error(f"RapidAPI request failed: {str(e)}")
        raise

def _process_api_request(request_key: str, response_key: str, system_prompt: str):
    """Helper to process API requests for chat and code generation."""
    data = request.json
    if not data or not data.get(request_key):
        return jsonify({"error": f"{request_key.capitalize()} is required"}), 400

    message = data[request_key]

    try:
        response = make_rapidapi_request(message, system_prompt=system_prompt)
        result = response.get('result', 'No response received. The API might be down or the response format has changed.')
        return jsonify({response_key: result})
    except Exception as e:
        logger.error(f"Error processing {request_key}: {str(e)}")
        return jsonify({"error": f"Failed to process {request_key}"}), 500

@app.route('/')
def serve_index():
    """Serves the main index.html file from the frontend folder."""
    return app.send_static_file('index.html')

@app.route('/health', methods=['GET'])
def health_check():
    """Health check endpoint to confirm the server is running."""
    return jsonify({"status": "ok"}), 200

@app.route('/generate-code', methods=['POST'])
def generate_code():
    return _process_api_request("prompt", "code", CODE_GENERATION_PROMPT)

@app.route('/api/message', methods=['POST'])
def handle_message():
    return _process_api_request("message", "reply", M3GAN_PROMPT)

if __name__ == '__main__':
    app.run(debug=True)