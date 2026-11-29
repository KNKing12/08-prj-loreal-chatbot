/* DOM elements */
const chatForm = document.getElementById("chatForm");
const userInput = document.getElementById("userInput");
const chatWindow = document.getElementById("chatWindow");
const themeToggle = document.getElementById("themeToggle");
const languageSelect = document.getElementById("languageSelect");
const recommendations = document.getElementById("recommendations");
const recommendationsList = document.getElementById("recommendationsList");
const productSearchInput = document.getElementById("productSearch");
const productSearchStatus = document.getElementById("productSearchStatus");
const productDetailsModal = document.getElementById("productDetailsModal");
const closeProductDetailsBtn = document.getElementById(
  "closeProductDetailsBtn",
);
const productDetailsName = document.getElementById("productDetailsName");
const productDetailsBody = document.getElementById("productDetailsBody");
const productDetailsRoutineSection = document.getElementById(
  "productDetailsRoutineSection",
);
const productDetailsDescription = document.getElementById(
  "productDetailsDescription",
);
const productDetailsRoutineStep = document.getElementById(
  "productDetailsRoutineStep",
);
const productDetailsAddBtn = document.getElementById("productDetailsAddBtn");
const shoppingList = document.getElementById("shoppingList");
const shoppingCount = document.getElementById("shoppingCount");
const shoppingEmpty = document.getElementById("shoppingEmpty");
const shoppingItems = document.getElementById("shoppingItems");

// Remember the chosen language and use the correct reading direction.
const languageNames = {
  en: "English",
  es: "Spanish",
  fr: "French",
  pt: "Portuguese",
  ar: "Arabic",
  hi: "Hindi",
  "zh-Hans": "Simplified Chinese",
  ja: "Japanese",
  ko: "Korean",
};
let selectedLanguage = "en";
let activeProductDetailsProduct = "";
let productDetailsOpener = null;
let productDetailsRequest = 0;
const productDetailsCache = new Map();
let recommendedProducts = [];
let productSearchTimer = null;
let productSearchRequest = 0;
let productSearchController = null;
try {
  const savedLanguage = localStorage.getItem("loreal_language");
  if (Object.hasOwn(languageNames, savedLanguage))
    selectedLanguage = savedLanguage;
} catch (error) {
  console.warn("Could not load the language preference:", error);
}
languageSelect.value = selectedLanguage;
document.documentElement.lang = selectedLanguage;
document.documentElement.dir = selectedLanguage === "ar" ? "rtl" : "ltr";
languageSelect.addEventListener("change", () => {
  selectedLanguage = languageSelect.value;
  document.documentElement.lang = selectedLanguage;
  document.documentElement.dir = selectedLanguage === "ar" ? "rtl" : "ltr";
  applyLanguage();
  renderShoppingList();
  if (
    !productDetailsModal.classList.contains("hidden") &&
    activeProductDetailsProduct
  ) {
    openProductDetails(activeProductDetailsProduct, productDetailsOpener);
  }
  if (!viewSavesModal.classList.contains("hidden")) loadSavesList();
  try {
    localStorage.setItem("loreal_language", selectedLanguage);
  } catch (error) {
    console.warn("Could not save the language preference:", error);
  }
});

// Update interface text without changing existing conversation messages.
function applyLanguage() {
  document.querySelectorAll("[data-i18n]").forEach((element) => {
    element.textContent = translate(element.dataset.i18n);
  });
  document.querySelectorAll("[data-i18n-placeholder]").forEach((element) => {
    element.placeholder = translate(element.dataset.i18nPlaceholder);
  });
  document.querySelectorAll("[data-i18n-aria]").forEach((element) => {
    element.setAttribute("aria-label", translate(element.dataset.i18nAria));
  });
  const greeting = chatWindow.querySelector(".greeting");
  if (greeting) greeting.textContent = translate("greeting");
  userInput.placeholder = translate(isAwaitingUserInput ? "choose" : "ask");
  themeToggle.setAttribute(
    "aria-label",
    translate(document.body.dataset.theme === "night" ? "day" : "night"),
  );
  document.title = translate("title");
  recommendationsList
    .querySelectorAll(".product-photo-fallback img")
    .forEach((logo) => {
      logo.alt = translate("photoUnavailable");
    });
  recommendationsList
    .querySelectorAll(".product-match-note")
    .forEach((note) => {
      if (note.dataset.productName)
        note.textContent = `${translate("possiblePhoto")}: ${note.dataset.productName}`;
    });
}

// Toggle between the light and dark color themes.
themeToggle.addEventListener("click", () => {
  const isNightMode = document.body.dataset.theme !== "night";
  document.body.dataset.theme = isNightMode ? "night" : "day";
  themeToggle.setAttribute("aria-pressed", String(isNightMode));
  themeToggle.setAttribute(
    "aria-label",
    translate(isNightMode ? "day" : "night"),
  );
});

// Store chat history for context in API calls
let chatHistory = [];
let isAwaitingUserInput = false;
let recommendationRequest = 0;
let shoppingProducts = [];

// Restore the shopping list from this browser, if available.
try {
  const savedProducts = JSON.parse(
    localStorage.getItem("loreal_shopping_list") || "[]",
  );
  if (Array.isArray(savedProducts)) {
    shoppingProducts = savedProducts.filter(
      (product) => typeof product === "string",
    );
  }
} catch (error) {
  console.warn("Could not load the shopping list:", error);
}

// Show saved products and links to search for retailers in the user's region.
function renderShoppingList() {
  shoppingCount.textContent = `(${shoppingProducts.length})`;
  shoppingEmpty.hidden = shoppingProducts.length > 0;
  shoppingItems.innerHTML = "";
  shoppingProducts.forEach((product) => {
    const item = document.createElement("li");
    const name = document.createElement("span");
    name.textContent = product;
    const link = document.createElement("a");
    link.href = `https://www.google.com/search?${new URLSearchParams({ q: `${product} ${translate("find")}` })}`;
    link.target = "_blank";
    link.rel = "noopener noreferrer";
    link.textContent = translate("find");
    link.setAttribute("aria-label", `${translate("find")}: ${product}`);
    const removeButton = document.createElement("button");
    removeButton.type = "button";
    removeButton.className = "shopping-remove";
    removeButton.setAttribute(
      "aria-label",
      `${translate("remove")}: ${product}`,
    );
    removeButton.title = translate("remove");
    removeButton.innerHTML =
      '<span class="material-icons" aria-hidden="true">delete_outline</span>';
    removeButton.addEventListener("click", () => {
      shoppingProducts = shoppingProducts.filter((item) => item !== product);
      saveShoppingList();
      renderShoppingList();
    });
    item.appendChild(name);
    item.appendChild(link);
    item.appendChild(removeButton);
    shoppingItems.appendChild(item);
  });

  const product = productDetailsAddBtn.dataset.product;
  if (product) {
    const added = shoppingProducts.includes(product);
    productDetailsAddBtn.disabled = added;
    productDetailsAddBtn.textContent = translate(added ? "added" : "add");
    productDetailsAddBtn.setAttribute(
      "aria-label",
      `${translate(added ? "added" : "add")}: ${product}`,
    );
  }
}

function saveShoppingList() {
  try {
    localStorage.setItem(
      "loreal_shopping_list",
      JSON.stringify(shoppingProducts),
    );
  } catch (error) {
    console.warn("Could not save the shopping list:", error);
  }
}

renderShoppingList();

// Cloudflare Worker URL - Replace with your class-hosted Worker URL from README
const WORKER_URL = "https://chatbot.knking12.workers.dev/";

// System prompt that defines the chatbot's personality and expertise
const SYSTEM_PROMPT = `You are a knowledgeable, warm, and approachable L'Oréal Beauty Assistant.
Help people explore makeup, skincare, haircare, fragrances, and simple beauty routines.

Conversation style:
- Keep the conversation light, friendly, and natural, like a helpful beauty-savvy friend.
- Adapt your tone, wording, and level of detail to the way the user speaks. Be concise when they are brief and explain more when they ask for detail.
- Give practical, inclusive recommendations without pressure or judgment. Explain how to use products when it is useful.
- Use emojis sparingly and only when they fit the user's tone.
- Do not claim to diagnose or treat medical conditions. For persistent or concerning symptoms, suggest asking a qualified healthcare professional.

Recommendation flow:
- Before giving personalized product or routine recommendations, ask at least one friendly, relevant question if the user has not already shared the information needed to tailor the answer.
- In that first clarifying reply, ask just one question and do not include product names or specific recommendations. Wait for the user's answer before recommending.
- Do not repeat questions the user has already answered. If another important preference is still missing after their reply, ask one more short question before recommending.
- For each clarifying question, provide a few short, relevant answer choices under a separate **Options:** heading, using one • bullet per choice. Do not list products as answer choices. If the question cannot reasonably have suggested answers, invite a free-text answer instead.
- After the user answers, acknowledge their preference briefly and give recommendations tailored to it.
- If the user asks not to be questioned, give clearly labeled general suggestions instead of presenting them as personalized.
- When recommending specific products, end your reply with a heading exactly "Recommended products:" followed by a bullet list containing only the full product names, one per line. Do not include this section when you are not recommending specific products.

Help users feel confident and comfortable making their own choices.`;

// Set initial message
chatWindow.innerHTML = '<div class="msg ai greeting"></div>';

// Show example questions while the conversation is empty.
const promptSuggestions = document.createElement("div");
promptSuggestions.className = "prompt-suggestions";

const promptTitle = document.createElement("p");
promptTitle.className = "prompt-suggestions-title";
promptTitle.dataset.i18n = "tryAsking";
promptSuggestions.appendChild(promptTitle);

const promptList = document.createElement("div");
promptList.className = "prompt-suggestions-list";

["promptRoutine", "promptMoisturizer", "promptFoundation"].forEach((key) => {
  const button = document.createElement("button");
  button.type = "button";
  button.className = "prompt-suggestion";
  button.dataset.i18n = key;
  button.addEventListener("click", () => {
    userInput.value = button.textContent;
    chatForm.requestSubmit();
  });
  promptList.appendChild(button);
});

promptSuggestions.appendChild(promptList);
chatWindow.appendChild(promptSuggestions);

/**
 * Send user message to Cloudflare Worker and get AI response
 * @param {string} userMessage - The user's input text
 */
async function sendMessage(userMessage) {
  try {
    // Validate input
    if (!userMessage || userMessage.trim() === "") {
      displayMessage("ai", translate("emptyMessage"));
      return;
    }

    // Add user message to chat history
    chatHistory.push({
      role: "user",
      content: userMessage,
    });

    // Build messages array for API (include system prompt at start)
    const messagesForAPI = [
      {
        role: "system",
        content: `${SYSTEM_PROMPT}\nRespond in ${languageNames[selectedLanguage]}. Keep the headings "Options:" and "Recommended products:" exactly as written in English for the app, but write the choices and conversation in the selected language. Keep product names in their official form.`,
      },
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

      // Separate product names from the conversational reply
      const { reply, products } = extractProducts(aiMessage);
      findRecommendations(aiMessage, products);
      const options = extractOptions(reply);

      // Display AI response with options (if any)
      if (reply) displayMessage("ai", reply, options);

      // If there are options, disable the input temporarily
      if (options) {
        isAwaitingUserInput = true;
        userInput.disabled = true;
        userInput.placeholder = translate("choose");
      }
    } catch (fetchError) {
      // Handle fetch-specific errors
      if (fetchError.name === "AbortError") {
        displayMessage("ai", translate("error"));
      } else if (fetchError.message.includes("Failed to fetch")) {
        displayMessage("ai", translate("error"));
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

    displayMessage(
      "ai",
      selectedLanguage === "en" ? errorMessage : translate("error"),
    );
  }
}

// Read the product list at the end of an assistant reply.
function extractProducts(message) {
  const heading =
    /^[ \t]*(?:#{1,6}[ \t]*)?\*{0,2}recommended products:?\*{0,2}:?[ \t]*$/im.exec(
      message,
    );
  if (!heading) return { reply: message, products: [] };

  const productLines = message
    .slice(heading.index + heading[0].length)
    .trim()
    .split(/\r?\n/);
  const products = productLines
    .filter((line) => line.trim())
    .map((line) => {
      const match = line.trim().match(/^(?:[•*-]|\d+[.)])\s+(.+)$/);
      return match ? match[1].replace(/\*\*/g, "").trim() : "";
    });

  // Keep the original reply if the section does not contain a valid list.
  if (products.length === 0 || products.some((product) => !product)) {
    return { reply: message, products: [] };
  }

  return { reply: message.slice(0, heading.index).trim(), products };
}

// Ask the Worker to identify product names if the reply has no product list.
async function findRecommendations(message, products) {
  const request = ++recommendationRequest;
  const names =
    products.length > 0 ? products : await identifyProducts(message);
  if (request === recommendationRequest) updateRecommendations(names);
}

async function identifyProducts(message) {
  try {
    const response = await fetch(WORKER_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: [
          {
            role: "system",
            content:
              "Extract only specific product names that the assistant explicitly recommends in the supplied text. Return only a JSON array of full product names, or [] if there are no specific recommended products. Do not invent products.",
          },
          { role: "user", content: message },
        ],
      }),
    });
    if (!response.ok) return [];
    const data = await response.json();
    const content = data.choices?.[0]?.message?.content || "";
    const names = JSON.parse(
      content.replace(/^\s*```(?:json)?\s*|\s*```\s*$/gi, ""),
    );
    return Array.isArray(names)
      ? names
          .filter((name) => typeof name === "string" && name.trim())
          .slice(0, 8)
      : [];
  } catch (error) {
    console.warn("Could not identify recommended products:", error);
    return [];
  }
}

// Restore the most recent product recommendations from a saved conversation.
async function restoreRecommendations(history) {
  const request = ++recommendationRequest;
  for (const message of [...history].reverse()) {
    if (message.role !== "assistant") continue;
    const { products } = extractProducts(message.content);
    const names =
      products.length > 0 ? products : await identifyProducts(message.content);
    if (request !== recommendationRequest) return;
    if (names.length > 0) {
      updateRecommendations(names);
      return;
    }
  }
}

// Look for a close product match in the public Open Beauty Facts catalog.
async function loadProductPhoto(product, image, fallback, matchNote) {
  const shortenedName =
    /\btrue match\b/i.test(product) &&
    /\bfoundation\b/i.test(product) &&
    /\bsuper[\s-]+blendable\b/i.test(product);
  const searchName = product.replace(
    /\s*\((?:for|with|suitable for)\b[^)]*\)/gi,
    "",
  );
  const words = (
    shortenedName
      ? searchName.replace(/\bsuper[\s-]+blendable\b/gi, "")
      : searchName
  )
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/l['’]?oreal/g, " ")
    .replace(/[^a-z0-9]+/g, " ")
    .split(/\s+/)
    .filter(
      (word) =>
        word &&
        word !== "paris" &&
        word !== "and" &&
        word !== "for" &&
        word !== "with" &&
        (word.length >= 3 || /^\d+$/.test(word)),
    );
  if (words.length < 2) return;

  try {
    // Try the complete name first, then the product line and type.
    const productTypes = [
      "serum",
      "shampoo",
      "conditioner",
      "cleanser",
      "cream",
      "moisturizer",
      "mascara",
      "lipstick",
      "foundation",
      "sunscreen",
    ];
    const productType = words.find((word) => productTypes.includes(word));
    const searchTerms = [
      words.join(" "),
      `${words[0]} ${productType || words[words.length - 1]}`,
    ];

    for (const search of [...new Set(searchTerms)]) {
      const params = new URLSearchParams({
        search_terms: search,
        search_simple: "1",
        action: "process",
        json: "1",
        page_size: "50",
        fields: "product_name,brands,image_front_small_url",
      });
      const response = await fetch(
        `https://world.openbeautyfacts.org/cgi/search.pl?${params}`,
      );
      if (!response.ok) continue;
      const data = await response.json();
      let bestMatch = null;
      let bestScore = 0;
      (data.products || []).forEach((entry) => {
        const name = `${entry.brands || ""} ${entry.product_name || ""}`
          .normalize("NFKD")
          .replace(/[\u0300-\u036f]/g, "")
          .toLowerCase()
          .replace(/[^a-z0-9]+/g, " ")
          .split(/\s+/);
        const score =
          words.filter((word) => name.includes(word)).length / words.length;
        const matchingNumbers = words
          .filter((word) => /^\d+$/.test(word))
          .every((word) => name.includes(word));
        if (
          entry.image_front_small_url?.startsWith(
            "https://images.openbeautyfacts.org/",
          ) &&
          name.includes(words[0]) &&
          (!productType || name.includes(productType)) &&
          matchingNumbers &&
          score >= 0.75 &&
          score > bestScore
        ) {
          bestMatch = entry;
          bestScore = score;
        }
      });
      if (bestMatch) {
        image.alt = `Catalog photo: ${bestMatch.product_name}`;
        image.onload = () => {
          image.hidden = false;
          fallback.hidden = true;
          matchNote.hidden = bestScore === 1 && !shortenedName;
          matchNote.dataset.productName = bestMatch.product_name;
          matchNote.textContent = `${translate("possiblePhoto")}: ${bestMatch.product_name}`;
        };
        image.src = bestMatch.image_front_small_url;
        return;
      }
    }
  } catch (error) {
    console.warn("Could not find a product photo:", error);
  }
}

// Ask the class Worker for cautious product and routine guidance.
async function fetchProductDetails(product) {
  const controller = new AbortController();
  const timeoutId = setTimeout(() => controller.abort(), 10000);

  try {
    const response = await fetch(WORKER_URL, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        messages: [
          {
            role: "system",
            content: `For the product name supplied by the user, return only a JSON object with string fields "description" and "routineStep". Write in ${languageNames[selectedLanguage]}. Describe the general product category only when it is clear from the name; do not invent ingredients, benefits, or product-specific claims. Give a likely place in a routine only when the category is clear. If either detail is uncertain, say so in that field. Keep each field to one or two short sentences. Do not repeat a packaging disclaimer; the interface displays one separately.`,
          },
          { role: "user", content: `Product name: ${product}` },
        ],
      }),
      signal: controller.signal,
    });

    if (!response.ok) {
      throw new Error(`Product details request failed (${response.status}).`);
    }

    const data = await response.json();
    const content = data.choices?.[0]?.message?.content;
    if (typeof content !== "string" || !content.trim()) {
      throw new Error("The product details response was empty.");
    }

    const json = content.replace(
      /^\s*```(?:json)?\s*|\s*```\s*$/gi,
      "",
    );
    const details = JSON.parse(json);
    if (
      typeof details.description !== "string" ||
      typeof details.routineStep !== "string" ||
      !details.description.trim() ||
      !details.routineStep.trim()
    ) {
      throw new Error("The product details response had an invalid format.");
    }

    return {
      description: details.description.trim(),
      routineStep: details.routineStep.trim(),
    };
  } finally {
    clearTimeout(timeoutId);
  }
}

// Show cached details when available and load them for the selected language.
async function openProductDetails(product, opener) {
  activeProductDetailsProduct = product;
  productDetailsOpener = opener;
  const request = ++productDetailsRequest;
  const cacheKey = `${selectedLanguage}:${product}`;

  productDetailsName.textContent = product;
  productDetailsDescription.textContent = translate("detailsLoading");
  productDetailsRoutineStep.textContent = translate("detailsLoading");
  productDetailsRoutineSection.hidden = false;
  productDetailsBody.setAttribute("aria-busy", "true");
  productDetailsAddBtn.dataset.product = product;
  productDetailsAddBtn.disabled = shoppingProducts.includes(product);
  productDetailsAddBtn.textContent = translate(
    productDetailsAddBtn.disabled ? "added" : "add",
  );
  productDetailsAddBtn.setAttribute(
    "aria-label",
    `${productDetailsAddBtn.textContent}: ${product}`,
  );
  productDetailsModal.classList.remove("hidden");
  closeProductDetailsBtn.focus();

  const cachedDetails = productDetailsCache.get(cacheKey);
  if (cachedDetails) {
    productDetailsDescription.textContent = cachedDetails.description;
    productDetailsRoutineStep.textContent = cachedDetails.routineStep;
    productDetailsBody.setAttribute("aria-busy", "false");
    return;
  }

  try {
    const details = await fetchProductDetails(product);
    if (request !== productDetailsRequest) return;
    productDetailsCache.set(cacheKey, details);
    productDetailsDescription.textContent = details.description;
    productDetailsRoutineStep.textContent = details.routineStep;
  } catch (error) {
    console.error("Could not load product details:", error);
    if (request !== productDetailsRequest) return;
    productDetailsDescription.textContent = translate("detailsError");
    productDetailsRoutineStep.textContent = "";
    productDetailsRoutineSection.hidden = true;
  } finally {
    if (request === productDetailsRequest) {
      productDetailsBody.setAttribute("aria-busy", "false");
    }
  }
}

function closeProductDetails() {
  const opener = productDetailsOpener;
  productDetailsRequest++;
  activeProductDetailsProduct = "";
  productDetailsOpener = null;
  productDetailsModal.classList.add("hidden");
  if (opener?.isConnected) opener.focus();
}

// Show recommended products as cards without inserting HTML from the AI.
function updateRecommendations(products) {
  if (products.length === 0) return;

  recommendedProducts = products;
  recommendations.hidden = false;
  if (!productSearchInput.value.trim()) renderProductCards(products);
  renderShoppingList();
}

function renderProductCards(products) {
  recommendationsList.innerHTML = "";
  products.forEach((entry) => {
    const product = typeof entry === "string" ? entry : entry.name;
    if (typeof product !== "string" || !product.trim()) return;

    const item = document.createElement("li");
    const card = document.createElement("button");
    card.type = "button";
    card.className = "product-card";
    card.setAttribute("aria-haspopup", "dialog");
    card.setAttribute("aria-label", product);
    const image = document.createElement("img");
    image.alt = product;
    image.hidden = true;
    const fallback = document.createElement("span");
    fallback.className = "product-photo-fallback";
    const logo = document.createElement("img");
    logo.src = "img/loreal-logo.png";
    logo.alt = translate("photoUnavailable");
    fallback.appendChild(logo);
    const name = document.createElement("span");
    name.className = "product-card-name";
    name.textContent = product;
    const matchNote = document.createElement("span");
    matchNote.className = "product-match-note";
    matchNote.textContent = translate("possiblePhoto");
    matchNote.hidden = true;
    card.appendChild(image);
    card.appendChild(fallback);
    card.appendChild(name);
    card.appendChild(matchNote);
    card.addEventListener("click", () => openProductDetails(product, card));
    item.appendChild(card);
    recommendationsList.appendChild(item);
    if (
      typeof entry === "object" &&
      entry.imageUrl?.startsWith("https://images.openbeautyfacts.org/")
    ) {
      image.alt = product;
      image.onload = () => {
        image.hidden = false;
        fallback.hidden = true;
      };
      image.onerror = () => {
        image.hidden = true;
        fallback.hidden = false;
      };
      image.src = entry.imageUrl;
    } else {
      loadProductPhoto(product, image, fallback, matchNote);
    }
  });
}

function normalizeCatalogText(value) {
  return value
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, " ")
    .trim();
}

// Check the product title or primary brand, not later corporate brand tags.
function isLorealCatalogProduct(entry) {
  if (
    !entry ||
    typeof entry !== "object" ||
    typeof entry.product_name !== "string" ||
    !entry.product_name.trim()
  )
    return false;

  const productName = normalizeCatalogText(entry.product_name);
  if (/\bl\s*oreal(?:\s+paris)?\b/.test(productName)) return true;

  const primaryBrand =
    typeof entry.brands === "string" ? entry.brands.split(",")[0].trim() : "";
  return /^l\s*oreal(?:\s+paris)?$/.test(normalizeCatalogText(primaryBrand));
}

function setProductSearchStatus(key) {
  if (!key) {
    productSearchStatus.removeAttribute("data-i18n");
    productSearchStatus.textContent = "";
    return;
  }
  productSearchStatus.dataset.i18n = key;
  productSearchStatus.textContent = translate(key);
}

function cancelProductSearch() {
  clearTimeout(productSearchTimer);
  productSearchRequest++;
  productSearchController?.abort();
  productSearchController = null;
}

async function searchLorealProducts(query, request) {
  const controller = new AbortController();
  let timedOut = false;
  const timeoutId = setTimeout(() => {
    timedOut = true;
    controller.abort();
  }, 12000);
  productSearchController = controller;

  try {
    const searchText = /\bl\s*oreal\b/.test(normalizeCatalogText(query))
      ? query
      : `${query} L'Oréal Paris`;
    const params = new URLSearchParams({
      search_terms: searchText,
      search_simple: "1",
      action: "process",
      json: "1",
      page_size: "48",
      fields: "product_name,brands,image_front_small_url",
    });
    const response = await fetch(
      `https://world.openbeautyfacts.org/cgi/search.pl?${params}`,
      { signal: controller.signal },
    );
    if (!response.ok) {
      throw new Error(`Product search failed (${response.status}).`);
    }

    const data = await response.json();
    if (!Array.isArray(data.products)) {
      throw new Error("The product search response had an invalid format.");
    }

    const seenProducts = new Set();
    const products = data.products
      .filter(isLorealCatalogProduct)
      .map((entry) => {
        const productName = entry.product_name.trim();
        const primaryBrand =
          typeof entry.brands === "string"
            ? entry.brands.split(",")[0].trim()
            : "";
        const name = /\bl\s*oreal\b/.test(normalizeCatalogText(productName))
          ? productName
          : `${primaryBrand} ${productName}`;
        const imageUrl =
          typeof entry.image_front_small_url === "string" &&
          entry.image_front_small_url.startsWith(
            "https://images.openbeautyfacts.org/",
          )
            ? entry.image_front_small_url
            : "";
        return { name, imageUrl };
      })
      .filter((product) => {
        const key = normalizeCatalogText(product.name);
        if (seenProducts.has(key)) return false;
        seenProducts.add(key);
        return true;
      })
      .slice(0, 12);

    if (request !== productSearchRequest) return;
    renderProductCards(products);
    setProductSearchStatus(products.length ? "" : "noProductsFound");
  } catch (error) {
    if (request !== productSearchRequest) return;
    if (error.name === "AbortError" && !timedOut) return;
    console.error("Could not search L'Oréal products:", error);
    recommendationsList.innerHTML = "";
    setProductSearchStatus("productSearchError");
  } finally {
    clearTimeout(timeoutId);
    if (productSearchController === controller) productSearchController = null;
  }
}

productSearchInput.addEventListener("input", () => {
  cancelProductSearch();
  const query = productSearchInput.value.trim();

  if (!query) {
    setProductSearchStatus("");
    renderProductCards(recommendedProducts);
    return;
  }

  recommendationsList.innerHTML = "";
  setProductSearchStatus("searchingProducts");
  const request = productSearchRequest;
  productSearchTimer = setTimeout(
    () => searchLorealProducts(query, request),
    300,
  );
});

closeProductDetailsBtn.addEventListener("click", closeProductDetails);
productDetailsModal.addEventListener("click", (event) => {
  if (event.target === productDetailsModal) closeProductDetails();
});
productDetailsAddBtn.addEventListener("click", () => {
  const product = productDetailsAddBtn.dataset.product;
  if (!product || shoppingProducts.includes(product)) return;
  shoppingProducts.push(product);
  saveShoppingList();
  renderShoppingList();
  shoppingList.open = true;
});

document.addEventListener("keydown", (event) => {
  if (
    event.key === "Escape" &&
    !productDetailsModal.classList.contains("hidden")
  ) {
    closeProductDetails();
  }
});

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
    const questionText = message
      .split(/^[ \t]*(?:#{1,6}[ \t]*)?\*{0,2}options:?\*{0,2}:?[ \t]*$/im)[0]
      .trim();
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
          if (!isAwaitingUserInput) {
            userInput.disabled = false;
            userInput.placeholder = translate("ask");
            userInput.focus();
          }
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
  const lines = message.split(/\r?\n/);
  const headingIndex = lines.findIndex((line) =>
    /^[ \t]*(?:#{1,6}[ \t]*)?\*{0,2}options:?\*{0,2}:?[ \t]*$/i.test(line),
  );

  if (headingIndex === -1) return null;

  const options = [];
  for (const line of lines.slice(headingIndex + 1)) {
    const trimmedLine = line.trim();
    if (!trimmedLine) {
      if (options.length > 0) break;
      continue;
    }

    const optionMatch = trimmedLine.match(/^(?:[•*-]|\d+[.)])\s+(.+)$/);
    if (!optionMatch) {
      if (options.length > 0) break;
      continue;
    }

    options.push(optionMatch[1].trim());
  }

  return options.length > 0 ? options : null;
}

/* Handle form submit */
chatForm.addEventListener("submit", (e) => {
  e.preventDefault();

  // Get user input
  const message = userInput.value.trim();

  // Don't send empty messages
  if (!message) {
    alert(translate("emptyMessage"));
    userInput.focus();
    return;
  }

  if (message.length > 2000) {
    alert(translate("tooLong"));
    userInput.focus();
    return;
  }

  promptSuggestions.remove();

  // Display user message
  displayMessage("user", message);

  // Clear input field
  userInput.value = "";
  userInput.disabled = false;
  userInput.placeholder = translate("ask");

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
    alert(translate("noSave"));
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
    savesList.innerHTML = `<div class="empty-saves"><p>${translate("emptySaves")}</p></div>`;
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
          ${translate("load")}
        </button>
        <button class="save-action-btn delete-save-btn" onclick="deleteSaveRoutine(${save.id})">
          <span class="material-icons" style="font-size: 16px;">delete</span>
          ${translate("delete")}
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
    alert(translate("notFound"));
    return;
  }

  // Clear current chat and load saved history
  chatHistory = JSON.parse(JSON.stringify(save.chatHistory));

  // Clear chat window
  chatWindow.innerHTML = "";
  cancelProductSearch();
  productSearchInput.value = "";
  setProductSearchStatus("");
  recommendedProducts = [];
  recommendationRequest++;
  recommendationsList.innerHTML = "";
  recommendations.hidden = true;

  // Reload all messages into the chat
  chatHistory.forEach((msg, index) => {
    if (msg.role === "user") {
      displayMessage("user", msg.content);
    } else if (msg.role === "assistant") {
      const { reply } = extractProducts(msg.content);
      const options = extractOptions(reply);
      if (reply) displayMessage("ai", reply, options);
    }
  });
  restoreRecommendations(chatHistory);

  // Close the modal
  viewSavesModal.classList.add("hidden");

  // Show confirmation
  alert(`${translate("loaded")}: ${save.name}`);
}

/**
 * Delete a saved routine
 */
function deleteSaveRoutine(saveId) {
  const savedRecommendations =
    JSON.parse(localStorage.getItem("loreal_saves")) || [];
  const save = savedRecommendations.find((s) => s.id === saveId);

  if (!save) {
    alert(translate("notFound"));
    return;
  }

  if (confirm(`${translate("confirmDelete")} ${save.name}`)) {
    const updated = savedRecommendations.filter((s) => s.id !== saveId);
    localStorage.setItem("loreal_saves", JSON.stringify(updated));
    loadSavesList();
    alert(`${translate("deleted")}: ${save.name}`);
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
    alert(translate("nameRequired"));
    saveName.focus();
    return;
  }

  if (name.length < 3) {
    alert(translate("nameLength"));
    saveName.focus();
    return;
  }

  if (name.length > 50) {
    alert(translate("nameLength"));
    saveName.focus();
    return;
  }

  if (chatHistory.length === 0) {
    alert(translate("noSave"));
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
      const overwrite = confirm(`${translate("confirmOverwrite")} ${name}`);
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
      alert(translate("limit"));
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
    alert(`${translate("saved")}: ${name}`);
  } catch (error) {
    if (error.name === "QuotaExceededError") {
      alert(translate("storageFull"));
    } else {
      alert(translate("error"));
      console.error("Save error:", error);
    }
  }
});

// Apply the saved language after the page and its controls are ready.
applyLanguage();
