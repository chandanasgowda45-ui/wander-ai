const Notification = require('../models/Notification');
const smsService = require('./smsService');

exports.sendAlerts = async (event, user, contacts, address, coords) => {
    const results = [];

    for (const contact of contacts) {
        // 1. Send SMS (Twilio or Console Log)
        const smsResult = await smsService.sendEmergencyAlert(contact, user, coords, address);

        // 2. Persist Notification Record
        const notifRecord = await Notification.create({
            userId: user._id,
            emergencyEventId: event._id,
            contactName: contact.name,
            contactPhone: contact.phone,
            message: smsResult.body || "SMS Triggered",
            status: smsResult.success ? 'sent' : 'failed',
            sentAt: new Date()
        });

        results.push({
            contactName: contact.name,
            contactPhone: contact.phone,
            status: notifRecord.status
        });
    }

    return results;
};