const textInput = document.getElementById("textInput");
const systemPromptInput = document.getElementById("systemPromptInput");
const modelSelect = document.getElementById("modelSelect");
const autoSpeakToggle = document.getElementById("autoSpeakToggle");
const sendToAgentButton = document.getElementById("sendToAgentButton");
const useTranscriptButton = document.getElementById("useTranscriptButton");
const clearReplyButton = document.getElementById("clearReplyButton");
const agentReplyOutput = document.getElementById("agentReplyOutput");
const agentStatus = document.getElementById("agentStatus");

const voiceSelect = document.getElementById("voiceSelect");
const rateInput = document.getElementById("rateInput");
const pitchInput = document.getElementById("pitchInput");
const rateValue = document.getElementById("rateValue");
const pitchValue = document.getElementById("pitchValue");
const speakButton = document.getElementById("speakButton");
const speakReplyButton = document.getElementById("speakReplyButton");
const pauseButton = document.getElementById("pauseButton");
const resumeButton = document.getElementById("resumeButton");
const stopButton = document.getElementById("stopButton");
const speechStatus = document.getElementById("speechStatus");

const transcriptOutput = document.getElementById("transcriptOutput");
const startListeningButton = document.getElementById("startListeningButton");
const stopListeningButton = document.getElementById("stopListeningButton");
const copyTranscriptButton = document.getElementById("copyTranscriptButton");
const continuousToggle = document.getElementById("continuousToggle");
const listenStatus = document.getElementById("listenStatus");
const supportNote = document.getElementById("supportNote");

const synth = window.speechSynthesis;
const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition || null;

let availableVoices = [];
let recognition = null;
let isListening = false;

function populateVoices() {
  availableVoices = synth.getVoices().sort((a, b) =>
    a.name.localeCompare(b.name),
  );

  voiceSelect.innerHTML = "";

  if (!availableVoices.length) {
    const option = document.createElement("option");
    option.textContent = "No voices detected yet";
    option.value = "";
    voiceSelect.appendChild(option);
    return;
  }

  availableVoices.forEach((voice, index) => {
    const option = document.createElement("option");
    option.value = String(index);
    option.textContent = `${voice.name} (${voice.lang})${
      voice.default ? " • default" : ""
    }`;
    voiceSelect.appendChild(option);
  });
}

function updateSpeechStatus(label) {
  speechStatus.textContent = label;
}

function updateListenStatus(label) {
  listenStatus.textContent = label;
}

function updateAgentStatus(label) {
  agentStatus.textContent = label;
}

function speakText(textOverride) {
  const text = (textOverride ?? textInput.value).trim();
  if (!text) {
    updateSpeechStatus("Add text");
    textInput.focus();
    return;
  }

  synth.cancel();

  const utterance = new SpeechSynthesisUtterance(text);
  const selectedVoice = availableVoices[Number(voiceSelect.value)];

  if (selectedVoice) {
    utterance.voice = selectedVoice;
    utterance.lang = selectedVoice.lang;
  }

  utterance.rate = Number(rateInput.value);
  utterance.pitch = Number(pitchInput.value);

  utterance.onstart = () => updateSpeechStatus("Speaking");
  utterance.onpause = () => updateSpeechStatus("Paused");
  utterance.onresume = () => updateSpeechStatus("Speaking");
  utterance.onend = () => updateSpeechStatus("Finished");
  utterance.onerror = () => updateSpeechStatus("Error");

  synth.speak(utterance);
}

async function loadModels() {
  updateAgentStatus("Loading");

  try {
    const response = await fetch("/api/models");
    const payload = await response.json();

    modelSelect.innerHTML = "";

    if (!response.ok) {
      throw new Error(payload.error || "Could not load models.");
    }

    payload.models.forEach((modelName) => {
      const option = document.createElement("option");
      option.value = modelName;
      option.textContent = modelName;
      if (modelName === payload.defaultModel) {
        option.selected = true;
      }
      modelSelect.appendChild(option);
    });

    if (!payload.models.length) {
      const option = document.createElement("option");
      option.value = "";
      option.textContent = "No local models found";
      modelSelect.appendChild(option);
      updateAgentStatus("No models");
      supportNote.textContent =
        "Ollama is reachable, but there are no local models available yet.";
      return;
    }

    updateAgentStatus("Ready");
  } catch (error) {
    modelSelect.innerHTML = "";
    const option = document.createElement("option");
    option.value = "";
    option.textContent = "Ollama unavailable";
    modelSelect.appendChild(option);
    updateAgentStatus("Offline");
    supportNote.textContent =
      error.message ||
      "Could not connect to Ollama. Start the Ollama app and reload this page.";
  }
}

async function askAgent() {
  const message = textInput.value.trim();
  const model = modelSelect.value;

  if (!message) {
    updateAgentStatus("Add prompt");
    textInput.focus();
    return;
  }

  if (!model) {
    updateAgentStatus("No model");
    supportNote.textContent =
      "Choose a local model first. If none are listed, make sure Ollama is running.";
    return;
  }

  sendToAgentButton.disabled = true;
  updateAgentStatus("Thinking");
  agentReplyOutput.value = "";

  try {
    const response = await fetch("/api/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        model,
        message,
        systemPrompt: systemPromptInput.value.trim(),
      }),
    });

    const payload = await response.json();

    if (!response.ok) {
      throw new Error(payload.error || "The local model request failed.");
    }

    agentReplyOutput.value = payload.response || "";
    updateAgentStatus("Answered");

    if (autoSpeakToggle.checked && payload.response) {
      speakText(payload.response);
    }
  } catch (error) {
    updateAgentStatus("Error");
    agentReplyOutput.value = "";
    supportNote.textContent =
      error.message ||
      "The model could not answer. Confirm that Ollama is running and the selected model exists.";
  } finally {
    sendToAgentButton.disabled = false;
  }
}

function setupRecognition() {
  if (!SpeechRecognition) {
    startListeningButton.disabled = true;
    stopListeningButton.disabled = true;
    supportNote.textContent =
      "Speech recognition is not available in this browser. Use Chrome or Microsoft Edge for speech-to-text.";
    updateListenStatus("Unsupported");
    return;
  }

  recognition = new SpeechRecognition();
  recognition.continuous = continuousToggle.checked;
  recognition.interimResults = true;
  recognition.lang = "en-US";

  recognition.onstart = () => {
    isListening = true;
    updateListenStatus("Listening");
    supportNote.textContent =
      "Listening through your microphone. Speak naturally and the transcript will build below.";
  };

  recognition.onresult = (event) => {
    let finalTranscript = "";
    let interimTranscript = "";

    for (let i = 0; i < event.results.length; i += 1) {
      const part = event.results[i][0].transcript;
      if (event.results[i].isFinal) {
        finalTranscript += `${part} `;
      } else {
        interimTranscript += part;
      }
    }

    transcriptOutput.value = `${finalTranscript}${interimTranscript}`.trim();
  };

  recognition.onerror = (event) => {
    updateListenStatus("Error");
    supportNote.textContent = `Speech recognition error: ${event.error}`;
  };

  recognition.onend = () => {
    isListening = false;
    updateListenStatus("Ready");
    if (!supportNote.textContent.includes("error")) {
      supportNote.textContent =
        "Press Start Listening to capture more speech whenever you're ready.";
    }
  };
}

rateInput.addEventListener("input", () => {
  rateValue.textContent = `${Number(rateInput.value).toFixed(1)}x`;
});

pitchInput.addEventListener("input", () => {
  pitchValue.textContent = Number(pitchInput.value).toFixed(1);
});

speakButton.addEventListener("click", () => speakText());
speakReplyButton.addEventListener("click", () => speakText(agentReplyOutput.value));
pauseButton.addEventListener("click", () => synth.pause());
resumeButton.addEventListener("click", () => synth.resume());
stopButton.addEventListener("click", () => {
  synth.cancel();
  updateSpeechStatus("Stopped");
});

sendToAgentButton.addEventListener("click", askAgent);
clearReplyButton.addEventListener("click", () => {
  agentReplyOutput.value = "";
  updateAgentStatus("Ready");
});

startListeningButton.addEventListener("click", () => {
  if (!recognition || isListening) {
    return;
  }

  recognition.continuous = continuousToggle.checked;
  recognition.start();
});

stopListeningButton.addEventListener("click", () => {
  if (!recognition || !isListening) {
    return;
  }

  recognition.stop();
  updateListenStatus("Stopping");
});

copyTranscriptButton.addEventListener("click", async () => {
  const text = transcriptOutput.value.trim();
  if (!text) {
    supportNote.textContent = "There is no transcript to copy yet.";
    return;
  }

  try {
    await navigator.clipboard.writeText(text);
    supportNote.textContent = "Transcript copied to clipboard.";
  } catch {
    supportNote.textContent =
      "Clipboard copy was blocked by the browser. You can still select and copy the text manually.";
  }
});

useTranscriptButton.addEventListener("click", () => {
  const text = transcriptOutput.value.trim();
  if (!text) {
    supportNote.textContent = "Record something first, then send it to the agent.";
    return;
  }

  textInput.value = text;
  updateAgentStatus("Transcript loaded");
});

if (typeof speechSynthesis !== "undefined") {
  populateVoices();
  if (speechSynthesis.onvoiceschanged !== undefined) {
    speechSynthesis.onvoiceschanged = populateVoices;
  }
}

setupRecognition();
loadModels();

textInput.value =
  "Give me a warm, short spoken welcome for a hospital voice assistant.";
systemPromptInput.value =
  "You are a calm, helpful local voice assistant for a hospital support demo. Keep replies concise, clear, and natural to speak aloud.";
