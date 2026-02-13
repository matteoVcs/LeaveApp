"use client";

import { useEffect, useState } from "react";

/**
 * Toast Component
 * @param {string} message - The message to display
 * @param {string} type - 'success', 'error', 'info'
 * @param {function} onClose - Callback when toast is closed
 * @param {number} duration - Duration in ms (default 3000)
 */
export default function Toast({ message, type = "success", onClose, duration = 3000 }) {
    const [visible, setVisible] = useState(true);

    useEffect(() => {
        const timer = setTimeout(() => {
            setVisible(false);
            setTimeout(onClose, 300); // Wait for animation
        }, duration);

        return () => clearTimeout(timer);
    }, [duration, onClose]);

    if (!message) return null;

    const bgColors = {
        success: "bg-zinc-900 border-zinc-800 text-white",
        error: "bg-red-50 border-red-100 text-red-600",
        info: "bg-blue-50 border-blue-100 text-blue-600",
    };

    const icons = {
        success: (
            <svg className="w-5 h-5 text-green-500" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
            </svg>
        ),
        error: (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4m0 4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
        ),
        info: (
            <svg className="w-5 h-5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
        ),
    };

    return (
        <div
            className={`fixed bottom-8 right-8 z-50 flex items-center gap-3 px-6 py-4 rounded-2xl shadow-xl border transition-all duration-300 transform ${visible ? "translate-y-0 opacity-100" : "translate-y-4 opacity-0"
                } ${bgColors[type] || bgColors.success}`}
        >
            {icons[type]}
            <span className="font-medium text-sm">{message}</span>
        </div>
    );
}
