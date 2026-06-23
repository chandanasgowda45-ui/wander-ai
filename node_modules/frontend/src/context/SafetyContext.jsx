import React, { createContext, useContext, useState, useEffect, useRef } from 'react';
import { useUserLocation } from './LocationContext';
import { useAuth } from './AuthContext';

const SafetyContext = createContext();

export const SafetyProvider = ({ children }) => {
    const { coords, addressString } = useUserLocation();
    const { user } = useAuth();
    const [isEmergencyActive, setIsEmergencyActive] = useState(false);
    const [activeIncidentId, setActiveIncidentId] = useState(null);
    const [notificationStatus, setNotificationStatus] = useState([]);
    const [loading, setLoading] = useState(false);
    const trackingInterval = useRef(null);

    // Phase 6: Live Tracking every 30 seconds
    useEffect(() => {
        if (isEmergencyActive && activeIncidentId) {
            trackingInterval.current = setInterval(async () => {
                if (coords) {
                    try {
                        await fetch(`/api/v1/safety/incidents/${activeIncidentId}/track`, {
                            method: 'POST',
                            headers: { 'Content-Type': 'application/json' },
                            body: JSON.stringify({ lat: coords.lat, lng: coords.lng, timestamp: new Date() })
                        });
                    } catch (err) {
                        console.error("Tracking update failed", err);
                    }
                }
            }, 30000);
        } else {
            clearInterval(trackingInterval.current);
        }
        return () => clearInterval(trackingInterval.current);
    }, [isEmergencyActive, activeIncidentId, coords]);

    const triggerSOS = async () => {
        if (isEmergencyActive || loading) return { success: false, message: "SOS already active" };

        setLoading(true);
        try {
            // Phase 1 & 5: Create exactly one event and trigger SMS alerts
            const res = await fetch('/api/v1/safety/sos', {
                method: 'POST',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({
                    userId: user?._id,
                    location: addressString,
                    coords,
                    timestamp: new Date(),
                    type: 'immediate_danger'
                })
            });

            const data = await res.json();
            if (data.status === 'success') {
                setIsEmergencyActive(true);
                setActiveIncidentId(data.data.incidentId);
                setNotificationStatus(data.data.notifications || []);
                return { success: true };
            }
            throw new Error(data.message || "Failed to trigger SOS");
        } catch (err) {
            console.error("SOS Trigger Error:", err);
            return { success: false, message: err.message };
        } finally {
            setLoading(false);
        }
    };

    const stopEmergency = async () => {
        if (!activeIncidentId) return;
        setLoading(true);
        try {
            await fetch(`/api/v1/safety/incidents/${activeIncidentId}/resolve`, {
                method: 'PATCH',
                headers: { 'Content-Type': 'application/json' },
                body: JSON.stringify({ resolvedAt: new Date() })
            });
            setIsEmergencyActive(false);
            setActiveIncidentId(null);
            setNotificationStatus([]);
        } catch (err) {
            console.error("Resolution failed", err);
        } finally {
            setLoading(false);
        }
    };

    return (
        <SafetyContext.Provider value={{
            isEmergencyActive,
            triggerSOS,
            stopEmergency,
            loading,
            activeIncidentId,
            notificationStatus
        }}>
            {children}
        </SafetyContext.Provider>
    );
};

export const useSafety = () => useContext(SafetyContext);