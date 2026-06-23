import React, { useState } from 'react';
import SOSModal from '../components/safety/SOSModal';
import { useSafety } from '../context/SafetyContext';

const SafetyDashboard = () => {
    const { triggerSOS } = useSafety();

    const [showModal, setShowModal] = useState(false);
    const [loading, setLoading] = useState(false);

    const handleSOS = async () => {
        try {
            setLoading(true);

            const result = await triggerSOS();

            if (result.success) {
                alert('SOS sent successfully');
            } else {
                alert(result.message);
            }

            setShowModal(false);
        } catch (error) {
            alert(error.message);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className="flex flex-col items-center justify-center h-screen">
            <h1 className="text-3xl font-bold mb-10">
                Safety Guardian
            </h1>

            <button
                onClick={() => setShowModal(true)}
                className="w-48 h-48 rounded-full bg-red-600 text-white text-5xl font-bold"
            >
                SOS
            </button>

            {showModal && (
                <SOSModal
                    onConfirm={handleSOS}
                    onCancel={() => setShowModal(false)}
                    loading={loading}
                />
            )}
        </div>
    );
};

export default SafetyDashboard;