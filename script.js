
const API_URL =
  "https://jaypro-ai-backend.jassonjulius475.workers.dev/chat";

const chatBox = document.getElementById("chatBox");
const userInput = document.getElementById("userInput");
const sendBtn = document.getElementById("sendBtn");
const micBtn = document.getElementById("micBtn");
const stopBtn = document.getElementById("stopBtn");
const language = document.getElementById("language");
const robotStatus = document.getElementById("robotStatus");

let conversation = [];
let recognition = null;
let isListening = false;

function addMessage(message, type) {
  const div = document.createElement("div");

  div.className =
    type === "user" ? "user-message" : "bot-message";

  div.textContent = message;

  chatBox.appendChild(div);
  chatBox.scrollTop = chatBox.scrollHeight;
}

function speak(message) {
  if (!("speechSynthesis" in window)) {
    robotStatus.textContent = "Voice output is unavailable.";
    return;
  }

  speechSynthesis.cancel();

  const speech = new SpeechSynthesisUtterance(message);

  speech.lang = language.value;
  speech.rate = 0.80;
  speech.pitch = 1;
  speech.volume = 1;

  speech.onstart = () => {
    robotStatus.textContent = "JAYPRO AI is speaking...";
  };

  speech.onend = () => {
    robotStatus.textContent = "Ready to talk.";
  };

  speech.onerror = () => {
    robotStatus.textContent = "Voice playback problem.";
  };

  speechSynthesis.speak(speech);
}

async function askRobot() {
  const question = userInput.value.trim();

  if (!question || sendBtn.disabled) return;

  addMessage(question, "user");

  userInput.value = "";
  robotStatus.textContent = "JAYPRO AI is thinking...";
  sendBtn.disabled = true;

  try {
    const response = await fetch(API_URL, {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        message: question,
        history: conversation,
        language: language.value
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(
        data.error || "AI service unavailable."
      );
    }

    if (!data.reply) {
      throw new Error("No answer received.");
    }

    conversation.push(
      { role: "user", content: question },
      { role: "assistant", content: data.reply }
    );

    conversation = conversation.slice(-12);

    addMessage(data.reply, "bot");

    speak(data.reply);

  } catch (error) {
    addMessage(
      "Sorry, I cannot connect to my AI brain right now.",
      "bot"
    );

    robotStatus.textContent = "Connection problem.";

    console.error("JAYPRO AI error:", error);

  } finally {
    sendBtn.disabled = false;
  }
}

sendBtn.addEventListener("click", askRobot);

userInput.addEventListener("keydown", event => {
  if (event.key === "Enter") {
    askRobot();
  }
});

stopBtn.addEventListener("click", () => {
  if ("speechSynthesis" in window) {
    speechSynthesis.cancel();
  }

  robotStatus.textContent = "Speaking stopped.";
});

const SpeechRecognition =
  window.SpeechRecognition ||
  window.webkitSpeechRecognition;

if (SpeechRecognition) {
  recognition = new SpeechRecognition();

  recognition.continuous = false;
  recognition.interimResults = false;

  recognition.onstart = () => {
    isListening = true;
    robotStatus.textContent = "Listening...";
    micBtn.textContent = "🎙 LISTENING...";
  };

  recognition.onresult = event => {
    const spokenText =
      event.results[0][0].transcript;

    userInput.value = spokenText;
    askRobot();
  };

  recognition.onerror = () => {
    robotStatus.textContent = "Microphone error.";
  };

  recognition.onend = () => {
    isListening = false;
    micBtn.textContent = "🎤 TALK TO ROBOT";
  };

  micBtn.addEventListener("click", () => {
    if (isListening) return;

    recognition.lang = language.value;

    try {
      recognition.start();
    } catch (error) {
      robotStatus.textContent = "Microphone is busy.";
    }
  });

} else {
  micBtn.disabled = true;
  micBtn.textContent = "Voice input unavailable";
}
