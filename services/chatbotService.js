const axios = require("axios");
const { GoogleGenerativeAI } = require("@google/generative-ai");

const genAI = process.env.GEMINI_API_KEY ? new GoogleGenerativeAI(process.env.GEMINI_API_KEY) : null;
const PAGE_ACCESS_TOKEN = process.env.PAGE_ACCESS_TOKEN;

// ──────────────────────────────────────────────
// Keyword → handler mapping
// ──────────────────────────────────────────────
const KEYWORD_HANDLERS = [
  {
    keywords: ["hello", "hi", "chào", "xin chào", "hey"],
    handler: handleGreeting,
  },
  {
    keywords: ["help", "giúp", "hướng dẫn", "trợ giúp"],
    handler: handleHelp,
  },
  {
    keywords: ["thời tiết", "weather", "nhiệt độ"],
    handler: handleWeather,
  },
  {
    keywords: ["tỷ giá", "exchange", "usd", "đô la", "ngoại tệ"],
    handler: handleExchangeRate,
  },
  {
    keywords: ["giá vàng", "gold", "vàng"],
    handler: handleGoldPrice,
  },
  {
    keywords: ["công nghệ", "tech news", "tin công nghệ", "it"],
    handler: handleTechNews,
  },
];

// ──────────────────────────────────────────────
// Main message handler
// ──────────────────────────────────────────────
async function handleMessage(senderPsid, receivedMessage) {
  if (!receivedMessage.text) {
    // Handle non-text messages (images, stickers, etc.)
    await callSendAPI(senderPsid, {
      text: "👋 Mình chỉ hiểu tin nhắn văn bản thôi nhé! Gửi 'help' để xem hướng dẫn.",
    });
    return;
  }

  const messageText = receivedMessage.text.toLowerCase().trim();
  console.log(`📩 Received from ${senderPsid}: "${messageText}"`);

  // Check against keyword handlers
  for (const entry of KEYWORD_HANDLERS) {
    const matched = entry.keywords.some((kw) => messageText.includes(kw));
    if (matched) {
      const responseText = await entry.handler(messageText);
      await callSendAPI(senderPsid, { text: responseText });
      return;
    }
  }

  // ── Fallback: AI Response ──
  if (genAI) {
    try {
      const model = genAI.getGenerativeModel({ model: "gemini-1.5-flash" });
      const prompt = `Bạn là một nhân viên trực page thân thiện, nhiệt tình. Trả lời tin nhắn của khách hàng một cách ngắn gọn, không quá dài dòng.\nTin nhắn của khách hàng: "${receivedMessage.text}"`;
      const result = await model.generateContent(prompt);
      const responseText = result.response.text();
      
      await callSendAPI(senderPsid, { text: responseText });
    } catch (error) {
      console.error("Gemini API error:", error.message);
      await callSendAPI(senderPsid, {
        text: "⚠️ Hiện tại AI hỗ trợ đang gặp sự cố nhỏ, vui lòng thử lại sau!",
      });
    }
  } else {
    // Nếu chưa gắn API KEY
    await callSendAPI(senderPsid, {
      text: `🔁 Bạn nói: "${receivedMessage.text}"\n(Cần thêm GEMINI_API_KEY vào .env để bật AI)`,
    });
  }
}

// ──────────────────────────────────────────────
// Handle postback (button clicks from templates)
// ──────────────────────────────────────────────
async function handlePostback(senderPsid, receivedPostback) {
  const payload = receivedPostback.payload;
  console.log(`📩 Postback from ${senderPsid}: "${payload}"`);

  let responseText;
  switch (payload) {
    case "GET_STARTED":
      responseText =
        "🎉 Chào mừng bạn! Mình là chatbot hỗ trợ. Gửi 'help' để xem các lệnh mình hỗ trợ nhé!";
      break;
    case "HELP_PAYLOAD":
      responseText = buildHelpText();
      break;
    default:
      responseText = `Bạn đã chọn: ${payload}`;
  }

  await callSendAPI(senderPsid, { text: responseText });
}

// ──────────────────────────────────────────────
// Keyword Handlers
// ──────────────────────────────────────────────
function handleGreeting() {
  const greetings = [
    "👋 Xin chào! Mình là bot hỗ trợ. Gửi 'help' để xem hướng dẫn nhé!",
    "🤖 Hello! Mình có thể giúp gì cho bạn?",
    "😊 Chào bạn! Hỏi mình bất cứ điều gì nhé!",
  ];
  return greetings[Math.floor(Math.random() * greetings.length)];
}

function buildHelpText() {
  return [
    "📖 *Hướng dẫn sử dụng bot:*",
    "",
    '🔹 Gửi "chào" hoặc "hello" → Bot chào lại',
    '🔹 Gửi "thời tiết" → Xem thời tiết hiện tại',
    '🔹 Gửi "tỷ giá" → Xem tỷ giá USD/VND',
    '🔹 Gửi "giá vàng" → Xem giá vàng hôm nay',
    '🔹 Gửi "công nghệ" → Xem tin công nghệ mới nhất',
    '🔹 Gửi "help" → Xem hướng dẫn này',
    "",
    "💬 Các tin nhắn khác sẽ được echo lại.",
  ].join("\n");
}

function handleHelp() {
  return buildHelpText();
}

async function handleWeather(messageText) {
  try {
    // Using wttr.in free API (no API key needed)
    const city = extractCity(messageText) || "Hanoi";
    const url = `https://wttr.in/${encodeURIComponent(city)}?format=j1`;
    const { data } = await axios.get(url, { timeout: 5000 });

    const current = data.current_condition[0];
    const tempC = current.temp_C;
    const humidity = current.humidity;
    const desc = current.lang_vi?.[0]?.value || current.weatherDesc[0].value;
    const feelsLike = current.FeelsLikeC;

    return [
      `🌤️ Thời tiết tại *${city}*:`,
      `🌡️ Nhiệt độ: ${tempC}°C (cảm giác ${feelsLike}°C)`,
      `💧 Độ ẩm: ${humidity}%`,
      `📝 Mô tả: ${desc}`,
    ].join("\n");
  } catch (error) {
    console.error("Weather API error:", error.message);
    return "⚠️ Không thể lấy thông tin thời tiết lúc này. Vui lòng thử lại sau!";
  }
}

async function handleExchangeRate() {
  try {
    // Using exchangerate-api (free, no key needed)
    const { data } = await axios.get(
      "https://open.er-api.com/v6/latest/USD",
      { timeout: 5000 }
    );

    const vnd = data.rates.VND;
    const eur = data.rates.EUR;
    const jpy = data.rates.JPY;
    const lastUpdate = data.time_last_update_utc;

    return [
      "💱 *Tỷ giá ngoại tệ (cơ sở: 1 USD):*",
      `🇻🇳 VND: ${vnd.toLocaleString("vi-VN")}`,
      `🇪🇺 EUR: ${eur}`,
      `🇯🇵 JPY: ${jpy}`,
      `⏰ Cập nhật: ${lastUpdate}`,
    ].join("\n");
  } catch (error) {
    console.error("Exchange rate API error:", error.message);
    return "⚠️ Không thể lấy tỷ giá lúc này. Vui lòng thử lại sau!";
  }
}

async function handleGoldPrice() {
  try {
    // Using a free gold price API
    const { data } = await axios.get(
      "https://www.goldapi.io/api/XAU/USD",
      {
        timeout: 5000,
        headers: { "x-access-token": "goldapi-demo" },
      }
    );

    if (data && data.price) {
      return [
        "🥇 *Giá vàng thế giới:*",
        `💰 Giá hiện tại: $${data.price.toFixed(2)} /oz`,
        `📈 Cao nhất hôm nay: $${data.high_price?.toFixed(2) || "N/A"} /oz`,
        `📉 Thấp nhất hôm nay: $${data.low_price?.toFixed(2) || "N/A"} /oz`,
      ].join("\n");
    }

    throw new Error("Invalid response");
  } catch (error) {
    console.error("Gold price API error:", error.message);
    // Fallback with mock data
    return [
      "🥇 *Giá vàng (dữ liệu tham khảo):*",
      "💰 Giá vàng thế giới: ~$2,350 /oz",
      "⚠️ Dữ liệu có thể chưa được cập nhật real-time.",
      '💡 Truy cập https://www.goldprice.org để xem chi tiết.',
    ].join("\n");
  }
}

// ──────────────────────────────────────────────
// Utility: Extract city name from message
// ──────────────────────────────────────────────
function extractCity(text) {
  // Pattern: "thời tiết <city>" or "weather <city>"
  const patterns = [
    /th[oờ]i ti[eế]t\s+(?:ở\s+|tại\s+|t[aạ]i\s+)?(.+)/i,
    /weather\s+(?:in\s+|at\s+)?(.+)/i,
    /nhi[eệ]t [dđ][oộ]\s+(?:ở\s+|tại\s+)?(.+)/i,
  ];

  for (const pattern of patterns) {
    const match = text.match(pattern);
    if (match && match[1]) {
      return match[1].trim();
    }
  }

  return null; // Default handled by caller
}

// ──────────────────────────────────────────────
// Send message via Facebook Graph API
// ──────────────────────────────────────────────
async function callSendAPI(senderPsid, response) {
  const requestBody = {
    recipient: { id: senderPsid },
    message: response,
  };

  try {
    await axios.post(
      `https://graph.facebook.com/v19.0/me/messages`,
      requestBody,
      {
        params: { access_token: PAGE_ACCESS_TOKEN },
        headers: { "Content-Type": "application/json" },
      }
    );
    console.log(`✅ Message sent to ${senderPsid}`);
  } catch (error) {
    console.error(
      "❌ Unable to send message:",
      error.response?.data?.error || error.message
    );
  }
}

// ──────────────────────────────────────────────
// Handle Tech News (Hacker News)
// ──────────────────────────────────────────────
async function handleTechNews() {
  try {
    const { data } = await axios.get("https://hacker-news.firebaseio.com/v0/topstories.json?print=pretty");
    const topIds = data.slice(0, 5); // Lấy 5 bài viết đầu tiên
    
    // Fetch chi tiết từng bài
    const promises = topIds.map(id => axios.get(`https://hacker-news.firebaseio.com/v0/item/${id}.json`));
    const results = await Promise.all(promises);
    
    const newsLines = results.map((res, index) => `🔸 ${res.data.title}\n🔗 ${res.data.url || "N/A"}`).join("\n\n");
    
    return `📰 *Top Tin tức Công nghệ Hacker News:*\n\n${newsLines}`;
  } catch (error) {
    console.error("Tech news error:", error.message);
    return "⚠️ Không thể lấy thông tin công nghệ lúc này. Vui lòng thử lại sau!";
  }
}

module.exports = {
  handleMessage,
  handlePostback,
  callSendAPI,
};
