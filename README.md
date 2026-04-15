# Local Hospital Voice Agent

Local Hospital Voice Agent is a browser-based voice assistant demo that runs on your machine and connects to a local Ollama model. It combines:

- Browser speech-to-text for microphone input
- Browser text-to-speech for spoken replies
- A lightweight Python server for static hosting and API proxying
- Ollama for private, local AI chat inference

The default experience is tuned for a hospital-style assistant, but the app is intentionally flexible. You can change the system prompt and turn it into a different local voice agent without changing the code.

## Demo Overview

The interface includes three working areas:

- `Local AI Agent`: choose an Ollama model, type or load a transcript, and send prompts
- `Text To Speech`: select a browser voice, control rate and pitch, and speak any text or the latest reply
- `Speech To Text`: capture microphone input in supported browsers and reuse the transcript as a prompt

## Features

- Fully local AI workflow with Ollama at `http://127.0.0.1:11434`
- Simple Python backend with `GET /api/models` and `POST /api/chat`
- Customizable system prompt for different assistant personas
- Auto-speak option for model responses
- Continuous speech-recognition mode for smoother voice capture
- Clean single-page UI with no frontend build step

## Tech Stack

- `HTML`
- `CSS`
- `Vanilla JavaScript`
- `Python 3`
- `Ollama`
- Browser `SpeechRecognition` / `webkitSpeechRecognition`
- Browser `speechSynthesis`

## Project Structure

```text
.
|-- index.html    # App layout
|-- styles.css    # UI styling
|-- app.js        # Frontend speech + chat logic
|-- server.py     # Static file server and Ollama proxy
`-- README.md
```

## Requirements

Before running the app, make sure you have:

- Python 3.10+ installed
- Ollama installed and running locally
- At least one Ollama model pulled locally
- A modern browser

For best speech-to-text support, use:

- Google Chrome
- Microsoft Edge

## Quick Start

### 1. Start Ollama

Make sure Ollama is running locally and that you have a model available.

Example:

```powershell
ollama serve
ollama pull llama3.2:latest
```

If Ollama is already running as a background app on your machine, you can skip starting it manually.

### 2. Start the app server

From the project folder:

```powershell
python server.py
```

The server tries these ports in order:

- `8000`
- `8080`
- `8501`
- `8888`
- `9000`

You should see output like:

```text
Serving Voice Agent Studio at http://127.0.0.1:8000
```

### 3. Open the app

Visit the local URL printed in the terminal, for example:

```text
http://127.0.0.1:8000
```

### 4. Talk to the assistant

1. Select a local model
2. Type a prompt or record speech
3. Optionally edit the system prompt
4. Click `Ask Agent`
5. Listen to the answer with auto-speak or the speech controls

## How It Works

1. The browser captures spoken input using speech recognition when supported.
2. The transcript can be inserted into the main prompt box.
3. The frontend sends the prompt, selected model, and system prompt to the local Python backend.
4. The backend forwards the request to Ollama's chat API.
5. The frontend renders the reply and can read it aloud using browser text-to-speech.

## API Endpoints

### `GET /api/models`

Returns the list of local Ollama models plus the configured default model.

Example response:

```json
{
  "models": ["llama3.2:latest"],
  "defaultModel": "llama3.2:latest"
}
```

### `POST /api/chat`

Sends a chat request to Ollama.

Example request:

```json
{
  "model": "llama3.2:latest",
  "message": "Give me a warm welcome for patients arriving at the hospital.",
  "systemPrompt": "You are a calm, helpful hospital voice assistant."
}
```

Example response:

```json
{
  "response": "Welcome. We're here to help and guide you through each step today.",
  "model": "llama3.2:latest"
}
```

## Customization Ideas

- Change the default system prompt for a different assistant persona
- Point the UI at a different locally available Ollama model
- Adjust voice, speaking rate, and pitch for accessibility or tone
- Extend the backend with logging, conversation memory, or domain-specific prompts

## Troubleshooting

### Ollama unavailable

If the model list does not load:

- Confirm Ollama is running
- Confirm Ollama is reachable at `http://127.0.0.1:11434`
- Confirm you have at least one local model installed

### No speech recognition

If microphone transcription does not work:

- Use Chrome or Edge
- Allow microphone access in the browser
- Check whether your browser supports `SpeechRecognition` or `webkitSpeechRecognition`

### No text-to-speech voices

If the voice dropdown looks empty at first:

- Wait a moment for browser voices to load
- Refresh the page
- Check OS/browser voice support

## Notes

- This project keeps AI inference local by using Ollama on the same machine.
- Speech recognition and speech synthesis still depend on browser support and operating-system voice availability.
- The app does not require a frontend framework or bundler.

## License

Add the license you want for this repository, such as `MIT`, before publishing broadly.
