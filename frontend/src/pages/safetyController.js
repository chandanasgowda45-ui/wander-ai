const EmergencyEvent = require('../models/EmergencyEvent');
const EmergencyContact = require('../models/EmergencyContact');
const notificationService = require('./notificationService');

exports.triggerSOS = async (req, res) => {
    try {
        const { userId, location, coords, timestamp, type } = req.body;
        const user = req.user;

        // 1. Prevent Duplicate Active Incidents
        const existing = await EmergencyEvent.findOne({ userId, status: 'active' });
        if (existing) return res.status(200).json({ status: 'success', data: { incidentId: existing._id } });

        // 2. Create EmergencyEvent Record
        const event = await EmergencyEvent.create({
            userId,
            type,
            initialLocation: location,
            initialCoords: coords,
            trackingPoints: [{ ...coords, timestamp }],
            status: 'active',
            createdAt: timestamp
        });

        // 3. Fetch Contacts (with Test Relative fallback)
        let contacts = await EmergencyContact.find({ userId });
        if (contacts.length === 0) {
            contacts = [{
                name: "Test Relative",
                phone: "1234567891",
                relationship: "Relative"
            }];
        }

        // 4. Trigger Notification Workflow
        const notificationResults = await notificationService.sendAlerts(event, user, contacts, location);

        res.status(201).json({
            status: 'success',
            data: {
                incidentId: event._id,
                notifications: notificationResults
            }
        });
    } catch (err) {
        res.status(500).json({ status: 'error', message: err.message });
    }
};

exports.testNotification = async (req, res) => {
    try {
        const { coords, addressString } = req.body;
        const user = req.user || { name: "Test User" };

        const mockEvent = { _id: "test_id" };
        const contacts = [{
            name: "Test Relative",
            phone: "1234567891",
            relationship: "Relative"
        }];

        const results = await notificationService.sendAlerts(mockEvent, user, contacts, addressString || "Test Address", coords);

        res.status(200).json({
            status: 'success',
            message: "Test notification triggered",
            data: {
                recipient: contacts[0].name,
                payload: results[0]
            }
        });
    } catch (err) {
        res.status(500).json({ status: 'error', message: err.message });
    }
};

exports.trackUpdate = async (req, res) => {
    const { id } = req.params;
    const { lat, lng, timestamp } = req.body;
    await Incident.findByIdAndUpdate(id, {
        $push: { trackingPoints: { lat, lng, timestamp } }
    });
    res.status(200).json({ status: 'success' });
};

exports.resolveIncident = async (req, res) => {
    const { id } = req.params;
    await Incident.findByIdAndUpdate(id, { status: 'resolved', resolvedAt: new Date() });
    res.status(200).json({ status: 'success' });
};