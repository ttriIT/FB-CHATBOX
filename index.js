require("dotenv").config();
const express = require("express");
const bodyParser = require("body-parser");
const { handleMessage, handlePostback } = require("./services/chatbotService");

const app = express();
const PORT = process.env.PORT || 3000;

// Parse request body
app.use(bodyParser.json());

// ──────────────────────────────────────────────
// Root endpoint (health check)
// ──────────────────────────────────────────────
app.get("/", (req, res) => {
  res.send("🤖 FB Messenger Chatbot is running!");
});

// ──────────────────────────────────────────────
// Webhook Verification (GET)
// Facebook sends a GET request to verify the webhook URL.
// ──────────────────────────────────────────────
app.get("/webhook", (req, res) => {
  const VERIFY_TOKEN = process.env.VERIFY_TOKEN;

  const mode = req.query["hub.mode"];
  const token = req.query["hub.verify_token"];
  const challenge = req.query["hub.challenge"];

  if (mode && token) {
    if (mode === "subscribe" && token === VERIFY_TOKEN) {
      console.log("✅ Webhook verified successfully!");
      res.status(200).send(challenge);
    } else {
      console.warn("⚠️ Webhook verification failed. Token mismatch.");
      res.sendStatus(403);
    }
  } else {
    res.sendStatus(400);
  }
});

// ──────────────────────────────────────────────
// Webhook Handler (POST)
// Receives messages and events from Facebook Messenger.
// ──────────────────────────────────────────────
app.post("/webhook", (req, res) => {
  const body = req.body;

  // Verify this is a page subscription event
  if (body.object !== "page") {
    res.sendStatus(404);
    return;
  }

  // Iterate over each entry - there may be multiple if batched
  body.entry.forEach((entry) => {
    // Get the messaging array from the entry
    const webhookEvent = entry.messaging && entry.messaging[0];
    if (!webhookEvent) return;

    const senderPsid = webhookEvent.sender.id;
    console.log(`📨 Event from sender PSID: ${senderPsid}`);

    // Route to the appropriate handler
    if (webhookEvent.message) {
      handleMessage(senderPsid, webhookEvent.message);
    } else if (webhookEvent.postback) {
      handlePostback(senderPsid, webhookEvent.postback);
    }
  });

  // Return a '200 OK' response to all requests
  // Facebook requires a 200 within 20 seconds or it will retry
  res.status(200).send("EVENT_RECEIVED");
});

// ──────────────────────────────────────────────
// Start Server
// ──────────────────────────────────────────────
app.listen(PORT, () => {
  console.log(`
╔══════════════════════════════════════════════╗
║   🤖 FB Messenger Chatbot                   ║
║   🚀 Server running on port ${PORT}            ║
║   📡 Webhook URL: /webhook                  ║
║                                              ║
║   Powered by Node.js + Express               ║
╚══════════════════════════════════════════════╝
  `);
});
