import React from 'react';

const SOSModal = ({ onConfirm, onCancel, loading }) => {
    return (
        <div className="fixed inset-0 bg-black/70 flex items-center justify-center z-50">
            <div className="bg-white p-6 rounded-xl max-w-md w-full">
                <h2 className="text-2xl font-bold text-red-600 mb-4">
                    Confirm Emergency SOS
                </h2>

                <p className="mb-6">
                    Your current location will be sent to the Safety Guardian system.
                </p>

                <div className="flex gap-3">
                    <button
                        onClick={onConfirm}
                        disabled={loading}
                        className="bg-red-600 text-white px-4 py-2 rounded"
                    >
                        {loading ? 'Sending...' : 'Send SOS'}
                    </button>

                    <button
                        onClick={onCancel}
                        className="bg-gray-300 px-4 py-2 rounded"
                    >
                        Cancel
                    </button>
                </div>
            </div>
        </div>
    );
};

export default SOSModal;