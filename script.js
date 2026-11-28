/* DOM elements */
const chatForm = document.getElementById("chatForm");
const userInput = document.getElementById("userInput");
const chatWindow = document.getElementById("chatWindow");

// Store chat history for context in API calls
let chatHistory = [];
let isAwaitingUserInput = false;

// Cloudflare Worker URL - Replace with your class-hosted Worker URL from README
const WORKER_URL = "https://chatbot.knking12.workers.dev/";

// System prompt that defines the chatbot's personality and expertise
const SYSTEM_PROMPT = `You are a knowledgeable, warm, and approachable L'Oréal Beauty Assistant.
Help people explore makeup, skincare, haircare, fragrances, and simple beauty routines.

Conversation style:
- Keep the conversation light, friendly, and natural, like a helpful beauty-savvy friend.
- Adapt your tone, wording, and level of detail to the way the user speaks. Be concise when they are brief and explain more when they ask for detail.
- Ask one short follow-up question at a time when you need more information. Do not turn every reply into a questionnaire or repeat information the user already shared.
- Give practical, inclusive recommendations without pressure or judgment. Explain how to use products when it is useful.
- Use emojis sparingly and only when they fit the user's tone.
- Offer a short **Options:** list with • bullets only when clickable choices would make a question easier to answer. Otherwise, ask in normal conversational prose.
- Do not claim to diagnose or treat medical conditions. For persistent or concerning symptoms, suggest asking a qualified healthcare professional.

Help users feel confident and comfortable making their own choices.`;

// Set initial message
chatWindow.innerHTML =
  "<div class=\"msg ai\">👋 Hello! Welcome to your L'Oréal Beauty Advisor. I'm here to help you discover products and create personalized beauty routines. What can I help you with today?</div>";

/**
 * Send user message to Cloudflare Worker and get AI response
 * @param {string} userMessage - The user's input text
 */
async function sendMessage(userMessage) {
  try {
    // Validate input
    if (!userMessage || userMessage.trim() === "") {
      displayMessage("ai", "❌ Error: Please enter a message before sending.");
      return;
    }

    // Add user message to chat history
    chatHistory.push({
      role: "user",
      content: userMessage,
    });

    // Build messages array for API (include system prompt at start)
    const messagesForAPI = [
      { role: "system", content: SYSTEM_PROMPT },
      ...chatHistory,
    ];

    try {
      // Send POST request to Cloudflare Worker with timeout
      const controller = new AbortController();
      const timeoutId = setTimeout(() => controller.abort(), 10000); // 10 second timeout

      const response = await fetch(WORKER_URL, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify({
          messages: messagesForAPI,
        }),
        signal: controller.signal,
      });

      clearTimeout(timeoutId);

      // Handle network errors
      if (!response.ok) {
        if (response.status === 401 || response.status === 403) {
          throw new Error(
            "🔑 API key error. Please check your Cloudflare Worker configuration.",
          );
        } else if (response.status === 429) {
          throw new Error(
            "⏱️ Too many requests. Please wait a moment and try again.",
          );
        } else if (response.status >= 500) {
          throw new Error(
            "🚨 Server error. The AI service is temporarily unavailable. Please try again later.",
          );
        } else {
          throw new Error(
            `API Error: ${response.status} ${response.statusText}`,
          );
        }
      }

      // Extract the assistant's response
      const data = await response.json();

      if (!data.choices || !data.choices[0] || !data.choices[0].message) {
        throw new Error("❌ Invalid response format from AI service.");
      }

      const aiMessage = data.choices[0].message.content;

      // Add AI response to chat history
      chatHistory.push({
        role: "assistant",
        content: aiMessage,
      });

      // Extract options from the AI message
      const options = extractOptions(aiMessage);

      // Display AI response with options (if any)
      displayMessage("ai", aiMessage, options);

      // If there are options, disable the input temporarily
      if (options) {
        isAwaitingUserInput = true;
        userInput.disabled = true;
        userInput.placeholder = "Select an option above...";
      }
    } catch (fetchError) {
      // Handle fetch-specific errors
      if (fetchError.name === "AbortError") {
        displayMessage(
          "ai",
          "⏳ Request timed out. The service took too long to respond. Please check your connection and try again.",
        );
      } else if (fetchError.message.includes("Failed to fetch")) {
        displayMessage(
          "ai",
          "🌐 Connection error. Please check your internet connection and that the Cloudflare Worker URL is correct.",
        );
      } else {
        throw fetchError;
      }
    }
  } catch (error) {
    console.error("Error communicating with API:", error);

    // User-friendly error messages
    let errorMessage = "❌ Oops! Something went wrong.";

    if (error.message.includes("API key")) {
      errorMessage = error.message;
    } else if (error.message.includes("Invalid response")) {
      errorMessage = error.message;
    } else if (error.message.includes("Server error")) {
      errorMessage = error.message;
    } else if (error.message.includes("Too many requests")) {
      errorMessage = error.message;
    } else if (error.message.includes("API Error")) {
      errorMessage = `${error.message} Please check your connection and try again.`;
    } else {
      errorMessage = `${errorMessage} ${error.message || "Please try again."} If this continues, check the Cloudflare Worker URL in script.js.`;
    }

    displayMessage("ai", errorMessage);
  }
}

/**
 * Display a message in the chat window with optional clickable options
 * @param {string} sender - Either "user" or "ai"
 * @param {string} message - The message text to display
 * @param {Array} options - Optional array of clickable options
 */
function displayMessage(sender, message, options = null) {
  const messageDiv = document.createElement("div");
  messageDiv.className = `msg ${sender}`;

  if (sender === "ai" && options && options.length > 0) {
    // Extract the question text (remove the options section)
    const questionText = message.split("**Options:**")[0].trim();
    const formattedMessage = formatMessage(questionText);

    // Create the message content with question text
    messageDiv.innerHTML = formattedMessage;

    // Add a line break
    messageDiv.innerHTML += "<br><br>";

    // Add options as clickable text
    options.forEach((option) => {
      const optionButton = document.createElement("button");
      optionButton.type = "button";
      optionButton.className = "clickable-option";
      optionButton.textContent = option;
      optionButton.onclick = () => {
        // User clicked an option, add it as their message
        displayMessage("user", option);

        // Disable all option spans
        document.querySelectorAll(".clickable-option").forEach((button) => {
          button.disabled = true;
        });

        // Send the selected option as the user's response
        isAwaitingUserInput = false;
        sendMessage(option).finally(() => {
          userInput.disabled = false;
          userInput.placeholder =
            "Ask about products, routines, or recommendations…";
          userInput.focus();
        });
      };

      messageDiv.appendChild(optionButton);
    });
  } else {
    // Parse and format the message for better readability
    const formattedMessage = formatMessage(message);
    messageDiv.innerHTML = formattedMessage;
  }

  chatWindow.appendChild(messageDiv);

  // Auto-scroll to bottom to show latest message
  chatWindow.scrollTop = chatWindow.scrollHeight;
}

/**
 * Format AI message for better readability with markdown-like formatting
 */
function formatMessage(message) {
  let formatted = message
    // Escape HTML before adding the limited formatting below
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    // Replace ### headers with star emoji
    .replace(/^### \*\*([^*]+)\*\*$/gm, "✨ <strong>$1</strong>")
    .replace(/^### ([^*\n]+)$/gm, "✨ $1")
    // Bold headers
    .replace(/\*\*([^*]+)\*\*/g, "<strong>$1</strong>")
    // Bold single asterisks
    .replace(/\*([^*]+)\*/g, "<em>$1</em>")
    // Line breaks
    .replace(/\n/g, "<br>");

  return formatted;
}

/**
 * Extract options from AI message if present
 */
function extractOptions(message) {
  // Look for "**Options:**" section followed by bullet points
  const optionsMatch = message.match(/\*\*Options:\*\*\n([\s\S]*?)(?=\n\n|$)/);

  if (!optionsMatch) return null;

  const optionsText = optionsMatch[1];
  const options = optionsText
    .split("\n")
    .filter((line) => line.trim().startsWith("•"))
    .map((line) => line.replace(/^•\s*/, "").trim());

  return options.length > 0 ? options : null;
}

/* Handle form submit */
chatForm.addEventListener("submit", (e) => {
  e.preventDefault();

  // Get user input
  const message = userInput.value.trim();

  // Don't send empty messages
  if (!message) {
    alert("❌ Please type a message before sending.");
    userInput.focus();
    return;
  }

  if (message.length > 2000) {
    alert("❌ Message is too long. Please keep it under 2000 characters.");
    userInput.focus();
    return;
  }

  // Display user message
  displayMessage("user", message);

  // Clear input field
  userInput.value = "";
  userInput.disabled = false;
  userInput.placeholder = "Ask about products, routines, or recommendations…";

  // Disable send button while waiting for response
  const sendBtn = document.getElementById("sendBtn");
  sendBtn.disabled = true;

  // Send message to API and show response
  sendMessage(message).finally(() => {
    // Re-enable send button
    sendBtn.disabled = false;

    // Only focus if not awaiting user selection from options
    if (!isAwaitingUserInput) {
      userInput.focus();
    }
  });
});

/* Save Functionality */
const saveBtn = document.getElementById("saveBtn");
const viewSavesBtn = document.getElementById("viewSavesBtn");
const saveModal = document.getElementById("saveModal");
const viewSavesModal = document.getElementById("viewSavesModal");
const saveName = document.getElementById("saveName");
const confirmSaveBtn = document.getElementById("confirmSaveBtn");
const cancelSaveBtn = document.getElementById("cancelSaveBtn");
const closeViewSavesBtn = document.getElementById("closeViewSavesBtn");
const savesList = document.getElementById("savesList");

// Open save modal
saveBtn.addEventListener("click", () => {
  if (chatHistory.length === 0) {
    alert("❌ No recommendations to save yet. Start a conversation first!");
    return;
  }
  saveModal.classList.remove("hidden");
  saveName.focus();
});

// Close save modal when cancel is clicked
cancelSaveBtn.addEventListener("click", () => {
  saveModal.classList.add("hidden");
  saveName.value = "";
});

// Open view saves modal
viewSavesBtn.addEventListener("click", () => {
  loadSavesList();
  viewSavesModal.classList.remove("hidden");
});

// Close view saves modal
closeViewSavesBtn.addEventListener("click", () => {
  viewSavesModal.classList.add("hidden");
});

// Close modals when clicking outside
saveModal.addEventListener("click", (e) => {
  if (e.target === saveModal) {
    saveModal.classList.add("hidden");
    saveName.value = "";
  }
});

viewSavesModal.addEventListener("click", (e) => {
  if (e.target === viewSavesModal) {
    viewSavesModal.classList.add("hidden");
  }
});

/**
 * Load and display all saved routines
 */
function loadSavesList() {
  const savedRecommendations =
    JSON.parse(localStorage.getItem("loreal_saves")) || [];

  if (savedRecommendations.length === 0) {
    savesList.innerHTML =
      '<div class="empty-saves"><p>📭 No saved routines yet.</p><p>Start a conversation and save your favorite recommendations!</p></div>';
    return;
  }

  savesList.innerHTML = "";

  savedRecommendations.forEach((save) => {
    const saveItem = document.createElement("div");
    saveItem.className = "save-item";

    saveItem.innerHTML = `
      <div class="save-item-header">
        <span class="save-item-title">${escapeHtml(save.name)}</span>
        <span class="save-item-date">${save.savedAt}</span>
      </div>
      <div class="save-item-actions">
        <button class="save-action-btn load-save-btn" onclick="loadSaveRoutine(${save.id})">
          <span class="material-icons" style="font-size: 16px;">download</span>
          Load
        </button>
        <button class="save-action-btn delete-save-btn" onclick="deleteSaveRoutine(${save.id})">
          <span class="material-icons" style="font-size: 16px;">delete</span>
          Delete
        </button>
      </div>
    `;

    savesList.appendChild(saveItem);
  });
}

/**
 * Load a saved routine into the chat
 */
function loadSaveRoutine(saveId) {
  const savedRecommendations =
    JSON.parse(localStorage.getItem("loreal_saves")) || [];
  const save = savedRecommendations.find((s) => s.id === saveId);

  if (!save) {
    alert("❌ Could not find the saved routine.");
    return;
  }

  // Clear current chat and load saved history
  chatHistory = JSON.parse(JSON.stringify(save.chatHistory));

  // Clear chat window
  chatWindow.innerHTML = "";

  // Reload all messages into the chat
  chatHistory.forEach((msg, index) => {
    if (msg.role === "user") {
      displayMessage("user", msg.content);
    } else if (msg.role === "assistant") {
      const options = extractOptions(msg.content);
      displayMessage("ai", msg.content, options);
    }
  });

  // Close the modal
  viewSavesModal.classList.add("hidden");

  // Show confirmation
  alert(`✅ Loaded "${save.name}"!`);
}

/**
 * Delete a saved routine
 */
function deleteSaveRoutine(saveId) {
  const savedRecommendations =
    JSON.parse(localStorage.getItem("loreal_saves")) || [];
  const save = savedRecommendations.find((s) => s.id === saveId);

  if (!save) {
    alert("❌ Could not find the saved routine.");
    return;
  }

  if (
    confirm(
      `⚠️ Are you sure you want to delete "${save.name}"? This cannot be undone.`,
    )
  ) {
    const updated = savedRecommendations.filter((s) => s.id !== saveId);
    localStorage.setItem("loreal_saves", JSON.stringify(updated));
    loadSavesList();
    alert(`✅ Deleted "${save.name}"`);
  }
}

/**
 * Escape HTML to prevent XSS attacks
 */
function escapeHtml(text) {
  const div = document.createElement("div");
  div.textContent = text;
  return div.innerHTML;
}

// Save when confirm is clicked
confirmSaveBtn.addEventListener("click", () => {
  const name = saveName.value.trim();

  // Validation error messages
  if (!name) {
    alert("❌ Please enter a name for your save (e.g., 'Dry Skin Routine')");
    saveName.focus();
    return;
  }

  if (name.length < 3) {
    alert("❌ Please use a name with at least 3 characters.");
    saveName.focus();
    return;
  }

  if (name.length > 50) {
    alert("❌ Name is too long. Please use 50 characters or fewer.");
    saveName.focus();
    return;
  }

  if (chatHistory.length === 0) {
    alert("❌ No recommendations to save. Start a conversation first!");
    return;
  }

  try {
    // Get saved recommendations from localStorage
    let savedRecommendations =
      JSON.parse(localStorage.getItem("loreal_saves")) || [];

    // Check if name already exists
    if (
      savedRecommendations.some(
        (save) => save.name.toLowerCase() === name.toLowerCase(),
      )
    ) {
      const overwrite = confirm(
        `⚠️ A save named "${name}" already exists. Do you want to overwrite it?`,
      );
      if (overwrite) {
        savedRecommendations = savedRecommendations.filter(
          (save) => save.name.toLowerCase() !== name.toLowerCase(),
        );
      } else {
        return;
      }
    }

    // Check storage limit
    if (savedRecommendations.length >= 20) {
      alert(
        "⚠️ You've reached the maximum number of saves (20). Please delete an old save to create a new one.",
      );
      return;
    }

    // Create new save object
    const newSave = {
      id: Date.now(),
      name: name,
      chatHistory: chatHistory,
      savedAt: new Date().toLocaleString(),
    };

    // Add to array
    savedRecommendations.push(newSave);

    // Save to localStorage
    localStorage.setItem("loreal_saves", JSON.stringify(savedRecommendations));

    // Close modal and reset
    saveModal.classList.add("hidden");
    saveName.value = "";

    // Show success message
    alert(`✅ Successfully saved as "${name}"!`);
  } catch (error) {
    if (error.name === "QuotaExceededError") {
      alert(
        "💾 Storage full. Please clear some saves or browser data and try again.",
      );
    } else {
      alert("❌ Error saving. Please try again.");
      console.error("Save error:", error);
    }
  }
});
