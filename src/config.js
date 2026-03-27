// src/config.js
export const WEBHOOK_URL = "https://sunilkumarkv.app.n8n.cloud/webhook/attendance";

export async function callWebhook(data) {
  try {
    const res = await fetch(WEBHOOK_URL, {
      method: "POST",
      headers: { 
        "Content-Type": "application/json",
        "Accept": "application/json"
      },
      body: JSON.stringify(data)
    });
    if (!res.ok) throw new Error(`HTTP error: ${res.status}`);
    return await res.json();
  } catch (err) {
    console.error("Webhook error:", err);
    throw err;
  }
}
