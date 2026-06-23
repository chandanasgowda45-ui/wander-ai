const EmergencyEvent = require('./emergencyEventModel');

exports.triggerSOS = async (req, res) => {
    try {
        const { lat, lng, address } = req.body;

        if (!lat || !lng) {
            return res.status(400).json({
                status: 'fail',
                message: 'Latitude and Longitude are required'
            });
        }

        const newEvent = await EmergencyEvent.create({
            user: req.user._id,
            location: {
                lat,
                lng,
                address
            }
        });

        res.status(201).json({
            status: 'success',
            data: {
                event: newEvent
            }
        });

    } catch (err) {
        console.error('SOS Error:', err);

        res.status(500).json({
            status: 'fail',
            message: err.message
        });
    }
};