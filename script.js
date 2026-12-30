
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
let currentImageData = null;
let recognition = null;

const SpeechRecognition =
  window.SpeechRecognition || window.webkitSpeechRecognition;


// --------------------------------------------------
// GENERAL MESSAGE DISPLAY
// --------------------------------------------------

function addMessage(message, sender) {
  const element = document.createElement("div");

  element.className =
    sender === "user" ? "user-message" : "bot-message";

  element.textContent = message;

  chatBox.appendChild(element);
  chatBox.scrollTop = chatBox.scrollHeight;

  return element;
}

function addSources(messageElement, sources) {
  if (!Array.isArray(sources) || sources.length === 0) return;

  const wrapper = document.createElement("div");
  wrapper.style.marginTop = "10px";

  const heading = document.createElement("strong");
  heading.textContent = "Sources:";
  wrapper.appendChild(heading);

  sources.forEach(source => {
    if (!source.url) return;

    try {
      const url = new URL(source.url);

      if (!["https:", "http:"].includes(url.protocol)) return;

      const link = document.createElement("a");
      link.href = url.href;
      link.target = "_blank";
      link.rel = "noopener noreferrer";
      link.textContent = source.title || source.url;

      link.style.display = "block";
      link.style.marginTop = "5px";

      wrapper.appendChild(link);
    } catch {
      // Ignore invalid source URLs.
    }
  });

  messageElement.appendChild(wrapper);
  chatBox.scrollTop = chatBox.scrollHeight;
}


// --------------------------------------------------
// SPEECH OUTPUT
// --------------------------------------------------

function speak(message) {
  if (!("speechSynthesis" in window)) return;

  window.speechSynthesis.cancel();

  const speech = new SpeechSynthesisUtterance(message);

  speech.lang = language ? language.value : "en-US";
  speech.rate = 0.80;
  speech.pitch = 1;
  speech.volume = 1;

  window.speechSynthesis.speak(speech);
}

if (stopBtn) {
  stopBtn.addEventListener("click", () => {
    if ("speechSynthesis" in window) {
      window.speechSynthesis.cancel();
    }

    if (robotStatus) {
      robotStatus.textContent = "Speaking stopped.";
    }
  });
}


// --------------------------------------------------
// NORMAL CHAT + LIVE INFORMATION
// --------------------------------------------------

async function askRobot() {
  const message = userInput.value.trim();

  if (!message) return;

  addMessage(message, "user");
  userInput.value = "";

  sendBtn.disabled = true;

  if (robotStatus) {
    robotStatus.textContent = "JAYPRO AI is thinking...";
  }

  try {
    const response = await fetch(API_URL + "/chat", {
      method: "POST",
      headers: {
        "Content-Type": "application/json"
      },
      body: JSON.stringify({
        message,
        history: conversationHistory,
        language: language.value
      })
    });

    const data = await response.json();

    if (!response.ok) {
      throw new Error(data.error || "Chat failed.");
    }

    if (!data.reply) {
      throw new Error("No answer returned.");
    }

    const botMessage = addMessage(data.reply, "bot");

    if (data.sources) {
      addSources(botMessage, data.sources);
    }

    conversationHistory.push(
      { role: "user", content: message },
      { role: "assistant", content: data.reply }
    );

    conversationHistory = conversationHistory.slice(-10);

    if (robotStatus) {
      robotStatus.textContent = "JAYPRO AI is ready.";
    }

    speak(data.reply);

  } catch (error) {
    addMessage("Error: " + error.message, "bot");

    if (robotStatus) {
      robotStatus.textContent = "Connection problem.";
    }

  } finally {
    sendBtn.disabled = false;
  }
}

if (sendBtn) {
  sendBtn.addEventListener("click", askRobot);
}

if (userInput) {
  userInput.addEventListener("keydown", event => {
    if (event.key === "Enter") {
      askRobot();
    }
  });
}


// --------------------------------------------------
// VOICE INPUT FOR ALL ORIGINAL TEXT BOXES
// --------------------------------------------------

function startVoiceInput(target, button, statusElement) {
  if (!SpeechRecognition) {
    statusElement.textContent =
      "Voice input is not supported by this browser. Try Chrome.";
    return;
  }

  if (recognition) {
    try {
      recognition.stop();
    } catch {
      // Recognition may already be stopped.
    }
  }

  const currentRecognition = new SpeechRecognition();

  recognition = currentRecognition;

  currentRecognition.lang = language.value;
  currentRecognition.continuous = false;
  currentRecognition.interimResults = true;

  button.disabled = true;
  button.textContent = "🎤 LISTENING...";

  statusElement.textContent = "Listening. Please speak...";

  let transcript = "";

  currentRecognition.onresult = event => {
    transcript = "";

    for (let i = 0; i < event.results.length; i++) {
      transcript += event.results[i][0].transcript;
    }

    target.value = transcript;
  };

  currentRecognition.onerror = event => {
    statusElement.textContent =
      "Microphone problem: " + event.error;
  };

  currentRecognition.onend = () => {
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

    if (recognition === currentRecognition) {
      recognition = null;
    }
  };

  try {
    currentRecognition.start();
  } catch (error) {
    button.disabled = false;
    statusElement.textContent =
      "Could not start microphone: " + error.message;
  }
}


// CHAT MICROPHONE

if (micBtn) {
  micBtn.addEventListener("click", () => {
    startVoiceInput(userInput, micBtn, robotStatus);
  });
}


// IMAGE PROMPT MICROPHONE

if (imageMicBtn) {
  imageMicBtn.addEventListener("click", () => {
    startVoiceInput(imagePrompt, imageMicBtn, imageStatus);
  });
}


// IMAGE QUESTION / EDIT MICROPHONE

if (questionMicBtn) {
  questionMicBtn.addEventListener("click", () => {
    startVoiceInput(
      imageQuestion,
      questionMicBtn,
      understandImageStatus
    );
  });
}


// --------------------------------------------------
// IMAGE GENERATION
// --------------------------------------------------

if (generateImageBtn) {
  generateImageBtn.addEventListener("click", async () => {
    const prompt = imagePrompt.value.trim();

    if (!prompt) {
      imageStatus.textContent =
        "Please describe your image first.";
      return;
    }

    generateImageBtn.disabled = true;
    imageStatus.textContent = "Creating your image...";

    generatedImage.style.display = "none";

    try {
      const response = await fetch(API_URL + "/generate-image", {
        method: "POST",
        headers: {
          "Content-Type": "application/json"
        },
        body: JSON.stringify({ prompt })
      });

      const data = await response.json();

      if (!response.ok) {
        throw new Error(data.error || "Generation failed.");
      }

      if (!data.image) {
        throw new Error("No image returned.");
      }

      generatedImage.src = data.image;
      generatedImage.style.display = "block";

      imageStatus.textContent =
        "Your image has been created!";

    } catch (error) {
      imageStatus.textContent =
        "Image error: " + error.message;

    } finally {
      generateImageBtn.disabled = false;
    }
  });
}


// --------------------------------------------------
// IMAGE RESULT AREA
// Creates a new result below the original image.
// No HTML or CSS file changes are required.
// --------------------------------------------------

let imageResultContainer = null;
let editedImageElement = null;

function createImageResultArea() {
  if (imageResultContainer) {
    return;
  }

  imageResultContainer = document.createElement("div");

  imageResultContainer.id = "jayproImageResult";
  imageResultContainer.style.display = "none";
  imageResultContainer.style.marginTop = "15px";

  const heading = document.createElement("h3");
  heading.textContent = "JAYPRO AI - EDITED IMAGE";

  editedImageElement = document.createElement("img");

  editedImageElement.id = "jayproEditedImage";
  editedImageElement.alt = "Image edited by JAYPRO AI";
  editedImageElement.style.display = "block";
  editedImageElement.style.maxWidth = "100%";
  editedImageElement.style.height = "auto";
  editedImageElement.style.marginTop = "10px";
  editedImageElement.style.borderRadius = "8px";

  imageResultContainer.appendChild(heading);
  imageResultContainer.appendChild(editedImageElement);

  imagePreview.insertAdjacentElement(
    "afterend",
    imageResultContainer
  );
}

createImageResultArea();


// --------------------------------------------------
// RESIZE IMAGE FOR IMAGE EDITING
// FLUX.2 reference images must be smaller than 512x512.
// --------------------------------------------------

function resizeImageForEditing(dataUrl) {
  return new Promise((resolve, reject) => {
    const image = new Image();

    image.onload = () => {
      const maxDimension = 511;

      const scale = Math.min(
        maxDimension / image.width,
        maxDimension / image.height,
        1
      );

      const width = Math.max(
        1,
        Math.floor(image.width * scale)
      );

      const height = Math.max(
        1,
        Math.floor(image.height * scale)
      );

      const canvas = document.createElement("canvas");

      canvas.width = width;
      canvas.height = height;

      const context = canvas.getContext("2d");

      if (!context) {
        reject(new Error("Could not process the image."));
        return;
      }

      context.drawImage(image, 0, 0, width, height);

      resolve(
        canvas.toDataURL("image/jpeg", 0.88)
      );
    };

    image.onerror = () => {
      reject(new Error("Could not load image for editing."));
    };

    image.src = dataUrl;
  });
}


// --------------------------------------------------
// DETECT IMAGE EDITING INSTRUCTIONS
// --------------------------------------------------

function isImageEditingRequest(question) {
  const editingWords =
    /\b(edit|change|replace|remove|add|redesign|modify|transform|recolor|resize|restore|improve|make it|turn it into|put|move|background|colour|color)\b/i;

  const swahiliEditingWords =
    /(badilisha|hariri|ondoa|ongeza|weka|geuza|hamisha|rekebisha|paka rangi|fanya iwe|ibadilishe|iboreshe|toa|ibadilishe kuwa)/i;

  return (
    editingWords.test(question) ||
    swahiliEditingWords.test(question)
  );
}


// --------------------------------------------------
// SELECT IMAGE
// --------------------------------------------------

if (imageFile) {
  imageFile.addEventListener("change", () => {
    const file = imageFile.files[0];

    selectedImageData = null;
    currentImageData = null;

    imagePreview.style.display = "none";
    imageAnswer.style.display = "none";

    if (imageResultContainer) {
      imageResultContainer.style.display = "none";
    }

    if (!file) return;

    const allowedTypes = [
      "image/jpeg",
      "image/png",
      "image/webp"
    ];

    if (!allowedTypes.includes(file.type)) {
      understandImageStatus.textContent =
        "Choose JPG, PNG or WEBP.";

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
      currentImageData = reader.result;

      imagePreview.src = selectedImageData;
      imagePreview.style.display = "block";

      understandImageStatus.textContent =
        "Image selected. Ask your question or give an editing instruction.";
    };

    reader.onerror = () => {
      understandImageStatus.textContent =
        "Could not read the image.";
    };

    reader.readAsDataURL(file);
  });
}


// --------------------------------------------------
// ANALYZE OR EDIT IMAGE
// --------------------------------------------------

if (understandImageBtn) {
  understandImageBtn.addEventListener("click", async () => {
    if (!currentImageData) {
      understandImageStatus.textContent =
        "Please select an image first.";

      return;
    }

    const question =
      imageQuestion.value.trim() ||
      "Describe this image in simple language.";

    const editing = isImageEditingRequest(question);

    understandImageBtn.disabled = true;

    imageAnswer.style.display = "none";

    try {
      if (editing) {
        understandImageStatus.textContent =
          "JAYPRO AI is editing your image...";

        const resizedImage =
          await resizeImageForEditing(currentImageData);

        const response = await fetch(API_URL + "/edit-image", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            image: resizedImage,
            prompt:
              question +
              ". Preserve the original subject's important identity, structure and details unless the user specifically requests a change. Make only the requested changes."
          })
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Image editing failed.");
        }

        if (!data.image) {
          throw new Error("No edited image returned.");
        }

        currentImageData = data.image;

        editedImageElement.src = data.image;
        imageResultContainer.style.display = "block";

        understandImageStatus.textContent =
          "Image editing completed. You can give another instruction to edit this result again.";

      } else {
        understandImageStatus.textContent =
          "Analyzing your image...";

        const response = await fetch(API_URL + "/understand-image", {
          method: "POST",
          headers: {
            "Content-Type": "application/json"
          },
          body: JSON.stringify({
            image: currentImageData,
            question
          })
        });

        const data = await response.json();

        if (!response.ok) {
          throw new Error(data.error || "Analysis failed.");
        }

        if (!data.answer) {
          throw new Error("No answer returned.");
        }

        imageAnswer.textContent = data.answer;
        imageAnswer.style.display = "block";

        understandImageStatus.textContent =
          "Analysis completed.";

        speak(data.answer);
      }

    } catch (error) {
      understandImageStatus.textContent =
        "Image error: " + error.message;

    } finally {
      understandImageBtn.disabled = false;
    }
  });
}


// --------------------------------------------------
// LANGUAGE CHANGE
// --------------------------------------------------

if (language) {
  language.addEventListener("change", () => {
    if (recognition) {
      recognition.lang = language.value;
    }
  });
}


// --------------------------------------------------
// INITIAL STATUS
// --------------------------------------------------

if (robotStatus) {
  robotStatus.textContent =
    "Hello! JAYPRO AI is ready.";
}
