import React from "react";
import { toast } from "react-hot-toast";
import { router } from "@inertiajs/react";

function openActionUrl(actionUrl) {
    if (!actionUrl || typeof window === "undefined") return;
    try {
        const parsed = new URL(actionUrl, window.location.origin);
        if (parsed.origin === window.location.origin) {
            router.visit(parsed.pathname + parsed.search + parsed.hash);
        } else {
            window.open(actionUrl, "_blank", "noopener,noreferrer");
        }
    } catch {
        router.visit(actionUrl);
    }
}

function renderToastMessage(message, actionUrl = null, t = null) {
    if (!actionUrl) return message;
    return (
        <div
            role="button"
            tabIndex={0}
            onClick={() => {
                if (t?.id) toast.dismiss(t.id);
                openActionUrl(actionUrl);
            }}
            onKeyDown={(e) => {
                if (e.key === "Enter" || e.key === " ") {
                    if (t?.id) toast.dismiss(t.id);
                    openActionUrl(actionUrl);
                }
            }}
            className="flex items-center gap-2 cursor-pointer"
        >
            <span className="leading-snug">{message}</span>
            <span className="shrink-0 text-xs font-bold underline text-blue-600">
                Open →
            </span>
        </div>
    );
}

export const useAlerts = () => {
    const successAlert = (message, position = "top-right", duration = 3500, actionUrl = null) => {
        if (!actionUrl) {
            toast.success(message, { duration, position });
            return;
        }
        toast.success((t) => renderToastMessage(message, actionUrl, t), {
            duration: Math.max(duration, 5000),
            position,
        });
    };

    const errorAlert = (message, position = "top-right", duration = 3500) => {
        toast.error(message, { duration, position });
    };

    const warningAlert = (message, position = "top-right", duration = 3500, actionUrl = null) => {
        toast((t) => renderToastMessage(message, actionUrl, t), {
            duration,
            position,
            className: "bg-yellow-800 text-white",
        });
    };

    const infoAlert = (message, position = "top-right", duration = 3500, actionUrl = null) => {
        toast((t) => renderToastMessage(message, actionUrl, t), {
            duration,
            position,
        });
    };

    const errorsHandling = (error, position = "top-right", duration = 3500) => {
        Object.keys(error).forEach((key) => {
            toast.error(error[key], { duration, position });
        });
    };

    return { successAlert, errorAlert, warningAlert, infoAlert, errorsHandling };
};
