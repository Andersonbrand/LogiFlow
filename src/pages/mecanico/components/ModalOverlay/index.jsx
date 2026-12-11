import React from 'react';

export default function ModalOverlay({ children, onClose }) {
    return (
        <div className="fixed inset-0 z-[200] flex items-center justify-center p-4 m-modal-overlay"
            style={{ backgroundColor: 'rgba(0,0,0,0.55)', backdropFilter: 'blur(2px)' }}>
            <div className="bg-white w-full max-w-lg rounded-2xl shadow-2xl m-modal-panel">
                {children}
            </div>
        </div>
    );
}
