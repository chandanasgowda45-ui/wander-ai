/**
 * WanderAI SMS Service Layer (Twilio-Ready)
 * Responsible for alerting emergency contacts with live Google Maps links.
 */
const twilio = require('twilio');

const accountSid = process.env.TWILIO_ACCOUNT_SID;
const authToken = process.env.TWILIO_AUTH_TOKEN;
const fromNumber = process.env.TWILIO_PHONE_NUMBER;

// Initialize client only if keys exist
const client = (accountSid && authToken) ? twilio(accountSid, authToken) : null;

exports.sendEmergencyAlert = async (contact, user, coords, address) => {
    const timestamp = new Date().toLocaleString();
    const messageBody = [
        "🚨 EMERGENCY ALERT 🚨",
        `The WanderAI user ${user.name} may be in danger and has activated SOS mode.`,
        "\nCurrent Location:",
        address || "Unknown Location",
        "\nLive GPS Link:",
        `https://maps.google.com/?q=${coords.lat},${coords.lng}`,
        `\nTimestamp: ${timestamp}`,
        "\nPlease contact them immediately."
    ].join("\n");

    if (!client) {
        console.warn(`[SMS Fallback] To: ${contact.phone} | Msg: ${messageBody}`);
        return { success: true, mode: 'log-fallback', body: messageBody };
    }

    try {
        const message = await client.messages.create({
            body: messageBody,
            from: fromNumber,
            to: contact.phone
        });
        return { success: true, sid: message.sid };
    } catch (err) {
        console.error(`SMS Failed to ${contact.phone}:`, err.message);
        return { success: false, error: err.message };
    }
};