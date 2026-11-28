# L'Oréal Beauty Chatbot – Setup Guide

## What Was Built

✅ **API Integration** — Complete connection to Cloudflare Worker  
✅ **Chat Functionality** — Message display, history tracking, and form handling  
✅ **L'Oréal Branding** — Professional UI with brand colors (gold #d4af37, dark charcoal)  
✅ **Conversational AI** — System prompt that guides the AI as a beauty expert  

---

## 🚀 Getting Started

### Step 1: Get Your Cloudflare Worker URL

Your teacher/instructor will provide a class-hosted Cloudflare Worker URL. This URL handles all OpenAI API calls securely (the API key is stored on the Worker, not in your code).

**Example:** `https://loreal-chatbot.your-subdomain.workers.dev/`

### Step 2: Update the Worker URL in `script.js`

Open [script.js](/script.js) and find this line (around line 11):

```javascript
const WORKER_URL = "https://loreal-chatbot.your-subdomain.workers.dev/";
```

Replace `your-subdomain` with the actual URL your instructor provided.

### Step 3: Run the Chatbot Locally

1. Open **index.html** in VS Code
2. Right-click and select **"Open with Live Server"** (or use the extension)
3. The chatbot will open in your browser

### Step 4: Test It Out

- Type a message like: "I have oily skin. What products do you recommend?"
- The chatbot will:
  1. Send your message + chat history to the Worker
  2. Worker sends request to OpenAI's API
  3. OpenAI returns a response
  4. Worker sends it back to your chatbot
  5. Your message appears in the chat window

---

## 📋 How It Works

### The Flow

```
You → Script.js → Cloudflare Worker → OpenAI API → Worker → Script.js → Chat Window
```

### Key Files

| File | Purpose |
|------|---------|
| **index.html** | Structure and UI layout |
| **style.css** | Styling with L'Oréal brand colors |
| **script.js** | Chat logic, API calls, message handling |

### Important Code Sections

**System Prompt** (lines 15-29 in script.js):
- Defines the AI's personality as a beauty expert
- Lists product categories (makeup, skincare, haircare, fragrances)
- Instructs it to be helpful, professional, and inclusive

**sendMessage() function** (lines 44-80):
- Builds the messages array with chat history
- Sends POST request to Cloudflare Worker
- Handles the response and displays it

**Message Display** (lines 82-95):
- Creates styled message divs for user and AI
- Auto-scrolls to show latest message

---

## 🎨 Customization Ideas

### Change the Brand Colors
In **style.css**, the gold color `#d4af37` appears throughout. You can:
- Change it to match L'Oréal's exact brand colors
- Adjust the dark charcoal `#2d2d2d` or `#1a1a1a`

### Modify the System Prompt
In **script.js** (lines 15-29), edit the SYSTEM_PROMPT to:
- Add more product categories
- Change the tone (more casual, more formal, etc.)
- Include specific product recommendations

### Update Header/Title
In **index.html** (line 20), change:
```html
<h1 class="site-title">✨ L'Oréal Beauty Advisor</h1>
```

---

## ⚠️ Important Security Notes

**NEVER:**
- ❌ Hardcode API keys in this code
- ❌ Create files like `secret.js` or `config.js`
- ❌ Commit credentials to GitHub

**WHY:** This code runs in the browser and is publicly visible. The Cloudflare Worker keeps your API key safe.

---

## 🐛 Troubleshooting

### "API Error: 404"
- Check the WORKER_URL in script.js matches what your instructor gave you
- Make sure there are no typos or trailing spaces

### "API Error: Network error"
- Ensure CORS is enabled on the Cloudflare Worker
- Check that your Worker is deployed and running

### No messages appearing
- Open browser console (F12 → Console tab)
- Look for error messages
- Verify your Worker URL is correct

### Empty response from AI
- Check the Worker logs on Cloudflare Dashboard
- Verify the API key on the Worker is valid

---

## 📚 Learn More

- [OpenAI API Docs](https://platform.openai.com/docs)
- [Cloudflare Workers](https://workers.cloudflare.com/)
- [L'Oréal Brand Guidelines](https://www.futurebrand.com/work/loreal/)

---

## ✨ Next Steps

Once your API integration is working, consider:
1. Adding loading indicators while waiting for responses
2. Implementing conversation reset / clear chat button
3. Adding product recommendation cards with images
4. Saving chat history to localStorage
5. Adding more sophisticated styling with animations

Happy building! 🚀
