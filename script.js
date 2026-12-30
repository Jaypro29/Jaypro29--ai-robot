
const API_URL = "https://jaypro-ai-backend.jassonjulius475.workers.dev";

const chatBox = document.getElementById("chatBox");
const userInput = document.getElementById("userInput");
const sendBtn = document.getElementById("sendBtn");
const language = document.getElementById("language");
const micBtn = document.getElementById("micBtn");
const stopBtn = document.getElementById("stopBtn");
const robotStatus = document.getElementById("robotStatus");

const imagePrompt = document.getElementById("imagePrompt");
const imageMicBtn = document.getElementById("imageMicBtn");
const generateImageBtn = document.getElementById("generateImageBtn");
const imageStatus = document.getElementById("imageStatus");
const generatedImage = document.getElementById("generatedImage");

const imageFile = document.getElementById("imageFile");
const imagePreview = document.getElementById("imagePreview");
const imageQuestion = document.getElementById("imageQuestion");
const questionMicBtn = document.getElementById("questionMicBtn");
const understandImageBtn = document.getElementById("understandImageBtn");
const understandImageStatus = document.getElementById("understandImageStatus");
const imageAnswer = document.getElementById("imageAnswer");

let conversationHistory = [];
let selectedImageData = null;

const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;

let recognition = null;
let activeVoiceTarget = null;

function addMessage(message, sender) {
  const element = document.createElement("div");
  element.className =
    sender === "user" ? "user-message" : "bot-message";
  element.textContent = message;
  chatBox.appendChild(element);
  chatBox.scrollTop = chatBox.scrollHeight;
}

function speak(message) {
  if (!("speechSynthesis" in window)) return;

  window.speechSynthesis.cancel();

  const speech = new SpeechSynthesisUtterance(message);
  speech.lang = language.value;
  speech.rate = 0.80;
  speech.pitch = 1;
  speech.volume = 1;

  window.speechSynthesis.speak(speech);
}

if (stopBtn) {
  stopBtn.addEventListener("click", () => {
    window.speechSynthesis.cancel();
    robotStatus.textContent = "Speaking stopped.";
  });
}

async function askRobot() {
  const message = userInput.value.trim();
  if (!message) return;

  addMessage(message, "user");
  userInput.value = "";
  sendBtn.disabled = true;
  robotStatus.textContent = "JAYPRO AI is thinking...";

  try {
    const response = await fetch(API_URL + "/chat", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({
        message,
        history: conversationHistory,
        language: language.value
      })
    });

    const data = await response.json();
    if (!response.ok) throw new Error(data.error || "Chat failed.");
    if (!data.reply) throw new Error("No answer returned.");

    addMessage(data.reply, "bot");

    conversationHistory.push(
      {role: "user", content: message},
      {role: "assistant", content: data.reply}
    );
    conversationHistory = conversationHistory.slice(-10);

    robotStatus.textContent = "JAYPRO AI is ready.";
    speak(data.reply);

  } catch (error) {
    addMessage("Error: " + error.message, "bot");
    robotStatus.textContent = "Connection problem.";
  } finally {
    sendBtn.disabled = false;
  }
}

sendBtn.addEventListener("click", askRobot);

userInput.addEventListener("keydown", event => {
  if (event.key === "Enter") askRobot();
});

// VOICE INPUT FOR ANY TEXT BOX
function startVoiceInput(target, button, statusElement) {
  if (!SpeechRecognition) {
    statusElement.textContent =
      "Voice input is not supported by this browser. Try Chrome.";
    return;
  }

  if (recognition) {
    recognition.stop();
  }

  recognition = new SpeechRecognition();
  recognition.lang = language.value;
  recognition.continuous = false;
  recognition.interimResults = true;

  activeVoiceTarget = target;

  button.disabled = true;
  button.textContent = "🎤 LISTENING...";

  statusElement.textContent = "Listening. Please speak...";

  recognition.onresult = event => {
    let transcript = "";

    for (let i = 0; i < event.results.length; i++) {
      transcript += event.results[i][0].transcript;
    }

    activeVoiceTarget.value = transcript;
  };

  recognition.onerror = event => {
    statusElement.textContent =
      "Microphone problem: " + event.error;
  };

  recognition.onend = () => {
    button.disabled = false;

    if (button === micBtn) {
      button.textContent = "🎤 TALK TO ROBOT";
    } else if (button === imageMicBtn) {
      button.textContent = "🎤 SPEAK YOUR PROMPT";
    } else {
      button.textContent = "🎤 SPEAK YOUR QUESTION";
    }

    if (target === imagePrompt) {
      statusElement.textContent = "Voice prompt ready.";
    } else if (target === imageQuestion) {
      statusElement.textContent = "Voice question ready.";
    } else {
      statusElement.textContent = "Voice input completed.";
    }
  };

  recognition.start();
}

// CHAT MICROPHONE
micBtn.addEventListener("click", () => {
  startVoiceInput(userInput, micBtn, robotStatus);
});

// IMAGE PROMPT MICROPHONE
imageMicBtn.addEventListener("click", () => {
  startVoiceInput(imagePrompt, imageMicBtn, imageStatus);
});

// IMAGE QUESTION MICROPHONE
questionMicBtn.addEventListener("click", () => {
  startVoiceInput(
    imageQuestion,
    questionMicBtn,
    understandImageStatus
  );
});

// CREATE IMAGE
generateImageBtn.addEventListener("click", async () => {
  const prompt = imagePrompt.value.trim();

  if (!prompt) {
    imageStatus.textContent = "Please describe your image first.";
    return;
  }

  generateImageBtn.disabled = true;
  imageStatus.textContent = "Creating your image...";
  generatedImage.style.display = "none";

  try {
    const response = await fetch(API_URL + "/generate-image", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({prompt})
    });

    const data = await response.json();

    if (!response.ok) throw new Error(data.error || "Generation failed.");
    if (!data.image) throw new Error("No image returned.");

    generatedImage.src = data.image;
    generatedImage.style.display = "block";
    imageStatus.textContent = "Your image has been created!";

  } catch (error) {
    imageStatus.textContent = "Image error: " + error.message;
  } finally {
    generateImageBtn.disabled = false;
  }
});

// SELECT IMAGE
imageFile.addEventListener("change", () => {
  const file = imageFile.files[0];

  selectedImageData = null;
  imagePreview.style.display = "none";
  imageAnswer.style.display = "none";

  if (!file) return;

  const allowedTypes = ["image/jpeg", "image/png", "image/webp"];

  if (!allowedTypes.includes(file.type)) {
    understandImageStatus.textContent = "Choose JPG, PNG or WEBP.";
    imageFile.value = "";
    return;
  }

  if (file.size > 3.5 * 1024 * 1024) {
    understandImageStatus.textContent =
      "Choose an image smaller than 3.5 MB.";
    imageFile.value = "";
    return;
  }

  const reader = new FileReader();

  reader.onload = () => {
    selectedImageData = reader.result;
    imagePreview.src = selectedImageData;
    imagePreview.style.display = "block";
    understandImageStatus.textContent = "Image selected. Ask your question.";
  };

  reader.onerror = () => {
    understandImageStatus.textContent = "Could not read the image.";
  };

  reader.readAsDataURL(file);
});

// ANALYZE IMAGE
understandImageBtn.addEventListener("click", async () => {
  if (!selectedImageData) {
    understandImageStatus.textContent = "Please select an image first.";
    return;
  }

  const question = imageQuestion.value.trim() ||
    "Describe this image in simple language.";

  understandImageBtn.disabled = true;
  understandImageStatus.textContent = "Analyzing your image...";
  imageAnswer.style.display = "none";

  try {
    const response = await fetch(API_URL + "/understand-image", {
      method: "POST",
      headers: {"Content-Type": "application/json"},
      body: JSON.stringify({
        image: selectedImageData,
        question
      })
    });

    const data = await response.json();

    if (!response.ok) throw new Error(data.error || "Analysis failed.");
    if (!data.answer) throw new Error("No answer returned.");

    imageAnswer.textContent = data.answer;
    imageAnswer.style.display = "block";
    understandImageStatus.textContent = "Analysis completed.";
    speak(data.answer);

  } catch (error) {
    understandImageStatus.textContent =
      "Analysis error: " + error.message;
  } finally {
    understandImageBtn.disabled = false;
  }
});

language.addEventListener("change", () => {
  if (recognition) recognition.lang = language.value;
});

robotStatus.textContent = "Hello! JAYPRO AI is ready.";
