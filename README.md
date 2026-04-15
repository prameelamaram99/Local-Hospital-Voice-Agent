# Local Hospital Voice Agent

A local hospital voice assistant, or a customized voice agent based on the system prompt you provide, built with browser speech-to-text, browser text-to-speech, and Ollama for on-device AI chat.

I used AI to design the interface, connect the speech flow, and build the local backend. The project taught me how to combine voice UX with local LLMs into one usable prototype.

## Features

- Speech to text with the browser microphone APIs
- Local AI chat through Ollama models running on your machine
- Text to speech for prompts and model replies
- Customizable system prompt so the same app can behave like a hospital assistant or another voice agent
- Simple local Python server with a clean browser UI

## Tech stack

- `HTML`, `CSS`, `JavaScript`
- `Python 3`
- `Ollama`
- Browser `SpeechRecognition` and `speechSynthesis` APIs

## Run locally

1. Open PowerShell in `E:\VocieAgent-Hospital`
2. Start Ollama so the local API is available at `http://127.0.0.1:11434`
3. Run:

```powershell
python server.py
```

4. Open the local URL shown in the terminal, such as `http://127.0.0.1:8080`
5. Pick a model, speak or type a prompt, and let the browser read the answer aloud

## How it works

1. The browser captures speech using built-in speech recognition
2. The transcript or typed prompt is sent to the local Python backend
3. The backend forwards the request to a local Ollama model
4. The UI displays the reply and can automatically speak it with browser text-to-speech

## Challenge submission summary

Project title: `Local Hospital Voice Agent`

Description:

`A local hospital voice assistant or a customized voice agent based on the system prompt we provide, built with browser speech-to-text, browser text-to-speech, and Ollama for on-device AI chat. I used AI to design the interface, connect the speech flow, and build the local backend. The project taught me how to combine voice UX with local LLMs into one usable prototype.`

## Notes

- The backend calls your local Ollama server at `http://127.0.0.1:11434`
- For best speech-to-text support, use Google Chrome or Microsoft Edge
- Voice availability depends on your operating system and browser
- Text-to-speech usually works in most modern browsers

## Project files

- `index.html` contains the UI structure
- `styles.css` contains the styling
- `app.js` contains the speech and chat logic
- `server.py` serves the UI and exposes local `/api/models` and `/api/chat`
