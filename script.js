
const API_URL = "https://jaypro-ai-backend.jassonjulius475.workers.dev";

const chatBox = document.getElementById("chatBox");
const userInput = document.getElementById("userInput");
const sendBtn = document.getElementById("sendBtn");
const language = document.getElementById("language");
const micBtn = document.getElementById("micBtn");
const stopBtn = document.getElementById("stopBtn");
const robotStatus = document.getElementById("robotStatus");

// IMAGE GENERATION ELEMENTS
const imagePrompt = document.getElementById("imagePrompt");
const generateImageBtn = document.getElementById("generateImageBtn");
const imageStatus = document.getElementById("imageStatus");
const generatedImage = document.getElementById("generatedImage");

// IMAGE UNDERSTANDING ELEMENTS
const imageFile = document.getElementById("imageFile");
const imagePreview = document.getElementById("imagePreview");
const imageQuestion = document.getElementById("imageQuestion");
const understandImageBtn = document.getElementById("understandImageBtn");
const understandImageStatus = document.getElementById("understandImageStatus");
const imageAnswer = document.getElementById("imageAnswer");

let conversationHistory = [];
let selectedImageData = null;
let recognition = null;

// DISPLAY A MESSAGE IN THE CHAT
function addMessage(message, sender) {
  const messageElement = document.createElement("div");

  messageElement.className =
    sender === "user" ? "user-message" : "bot-message";

  messageElement.textContent = message;
  chatBox.appendChild(messageElement);

  chatBox.scrollTop = chatBox.scrollHeight;
}

// ROBOT SPEAKING
function speak(message) {
  if (!("speechSynthesis" in window)) {
    return;
  }

  window.speechSynthesis.cancel();

  const speech = new SpeechSynthesisUtterance(message);

  speech.lang = language.value;
  speech.rate = 0.80;
  speech.pitch = 1;
  speech.volume = 1;

  window.speechSynthesis.speak(speech);
}

// STOP ROBOT SPEAKING
if (stopBtn) {
  stopBtn.addEventListener("click", () => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    robotStatus.textContent = "Speaking stopped.";
  });
}

// SEND MESSAGE TO JAYPRO AI
async function askRobot() {
  const message = userInput.value.trim();

  if (!message) {
    return;
  }

  addMessage(message, "user");

  userInput.value = "";
  sendBtn.disabled = true;
  robotStatus.textContent = "JAYPRO AI is thinking...";

  try {
    const response = await fetch(API_URL + "/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        message: message,
        history: conversationHistory,
        language: language.value
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Unable to get a response.");
    }

    if (!data.reply) {
      throw new Error("JAYPRO AI returned an empty answer.");
    }

    addMessage(data.reply, "bot");

    conversationHistory.push(
      { role: "user", content: message },
      { role: "assistant", content: data.reply }
    );

    conversationHistory = conversationHistory.slice(-10);

    robotStatus.textContent = "JAYPRO AI is ready.";

    speak(data.reply);

  } catch (error) {
    addMessage(
      "Sorry, something went wrong: " + error.message,
      "bot"
    );

    robotStatus.textContent = "Connection problem.";
  } finally {
    sendBtn.disabled = false;
    userInput.focus();
  }
}

// SEND BUTTON
if (sendBtn) {
  sendBtn.addEventListener("click", askRobot);
}

// PRESS ENTER TO SEND
if (userInput) {
  userInput.addEventListener("keydown", (event) => {
    if (event.key === "Enter") {
      event.preventDefault();
      askRobot();
    }
  });
}

// MICROPHONE / VOICE INPUT
const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;

if (SpeechRecognition && micBtn) {
  recognition = new SpeechRecognition();

  recognition.continuous = false;
  recognition.interimResults = false;
  recognition.lang = language.value;

  recognition.onstart = () => {
    robotStatus.textContent = "Listening...";
    micBtn.textContent = "🎤 LISTENING...";
  };

  recognition.onresult = (event) => {
    const spokenText = event.results[0][0].transcript;

    userInput.value = spokenText;
    askRobot();
  };

  recognition.onerror = () => {
    robotStatus.textContent = "Microphone error. Try again.";
    micBtn.textContent = "🎤 TALK TO ROBOT";
  };

  recognition.onend = () => {
    micBtn.textContent = "🎤 TALK TO ROBOT";
  };

  micBtn.addEventListener("click", () => {
    recognition.lang = language.value;
    recognition.start();
  });

} else if (micBtn) {
  micBtn.disabled = true;
  micBtn.textContent = "VOICE INPUT NOT SUPPORTED";
}

// CHANGE LANGUAGE
if (language) {
  language.addEventListener("change", () => {
    if (recognition) {
      recognition.lang = language.value;
    }
  });
}

// CREATE AN IMAGE
if (generateImageBtn) {
  generateImageBtn.addEventListener("click", async () => {
    const prompt = imagePrompt.value.trim();

    if (!prompt) {
      imageStatus.textContent = "Please describe the image first.";
      return;
    }

    generateImageBtn.disabled = true;
    imageStatus.textContent = "JAYPRO AI is creating your image...";
    generatedImage.style.display = "none";

    try {
      const response = await fetch(API_URL + "/generate-image", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          prompt: prompt
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Image generation failed.");
      }

      if (!data.image) {
        throw new Error("No image was returned.");
      }

      generatedImage.src = data.image;
      generatedImage.style.display = "block";

      imageStatus.textContent = "Your image has been created!";

    } catch (error) {
      imageStatus.textContent =
        "Image error: " + error.message;
    } finally {
      generateImageBtn.disabled = false;
    }
  });
}

// READ IMAGE FILE FROM PHONE
if (imageFile) {
  imageFile.addEventListener("change", () => {
    const file = imageFile.files[0];

    selectedImageData = null;
    imagePreview.style.display = "none";
    imageAnswer.style.display = "none";

    if (!file) {
      understandImageStatus.textContent = "Waiting for an image.";
      return;
    }

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {
      understandImageStatus.textContent =
        "Please select a JPG, PNG or WEBP image.";
      imageFile.value = "";
      return;
    }

    if (file.size > 3.5 * 1024 * 1024) {
      understandImageStatus.textContent =
        "Image is too large. Please choose an image smaller than 3.5 MB.";
      imageFile.value = "";
      return;
    }

    const reader = new FileReader();

    reader.onload = () => {
      selectedImageData = reader.result;

      imagePreview.src = selectedImageData;
      imagePreview.style.display = "block";

      understandImageStatus.textContent =
        "Image selected. You can now ask JAYPRO AI about it.";
    };

    reader.onerror = () => {
      understandImageStatus.textContent =
        "Could not read this image. Please try another one.";
    };

    reader.readAsDataURL(file);
  });
}

// ASK JAYPRO AI TO UNDERSTAND THE IMAGE
if (understandImageBtn) {
  understandImageBtn.addEventListener("click", async () => {
    if (!selectedImageData) {
      understandImageStatus.textContent =
        "Please select an image first.";
      return;
    }

    const question =
      imageQuestion.value.trim() ||
      "Describe this image in simple language.";

    understandImageBtn.disabled = true;
    understandImageStatus.textContent =
      "JAYPRO AI is analyzing your image...";

    imageAnswer.style.display = "none";

    try {
      const response = await fetch(API_URL + "/understand-image", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({
          image: selectedImageData,
          question: question
        })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Image analysis failed.");
      }

      if (!data.answer) {
        throw new Error("No answer was returned.");
      }

      imageAnswer.textContent = data.answer;
      imageAnswer.style.display = "block";

      understandImageStatus.textContent =
        "Image analysis completed.";

      speak(data.answer);

    } catch (error) {
      understandImageStatus.textContent =
        "Analysis error: " + error.message;
    } finally {
      understandImageBtn.disabled = false;
    }
  });
}

robotStatus.textContent = "Hello! JAYPRO AI is ready.";
