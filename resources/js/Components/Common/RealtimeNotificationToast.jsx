import React, { useState, useEffect, useRef, useCallback } from "react";
import { usePage, router } from "@inertiajs/react";
import { Bell, X, ExternalLink, CheckCircle2, Calendar, FileText, Briefcase } from "lucide-react";

/**
 * Plays a pleasant notification chime using Web Audio API.
 */
function playLiveChime() {
  try {
    const AudioCtx = window.AudioContext || window.webkitAudioContext;
    if (!AudioCtx) return;
    const ctx = new AudioCtx();
    if (ctx.state === "suspended") {
      ctx.resume().catch(() => {});
    }

    const now = ctx.currentTime;
    const osc1 = ctx.createOscillator();
    const osc2 = ctx.createOscillator();
    const gain = ctx.createGain();

    osc1.type = "sine";
    osc2.type = "sine";

    osc1.frequency.setValueAtTime(659.25, now);
    osc1.frequency.exponentialRampToValueAtTime(880, now + 0.08);

    osc2.frequency.setValueAtTime(783.99, now);
    osc2.frequency.exponentialRampToValueAtTime(1046.5, now + 0.08);

    gain.gain.setValueAtTime(0.2, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + 0.45);

    osc1.connect(gain);
    osc2.connect(gain);
    gain.connect(ctx.destination);

    osc1.start(now);
    osc2.start(now);
    osc1.stop(now + 0.45);
    osc2.stop(now + 0.45);
  } catch (e) {
    // Ignore autoplay blocks
  }
}

function getTypeConfig(type) {
  const t = (type || "").toLowerCase();
  if (t.includes("offer") || t.includes("hired") || t.includes("approved")) {
    return {
      icon: CheckCircle2,
      badgeColor: "bg-emerald-500",
      accentBg: "bg-emerald-50 text-emerald-700 border-emerald-200",
      tag: t.includes("offer") ? "Offer Letter" : "Approved",
    };
  }
  if (t.includes("interview")) {
    return {
      icon: Calendar,
      badgeColor: "bg-purple-500",
      accentBg: "bg-purple-50 text-purple-700 border-purple-200",
      tag: "Interview",
    };
  }
  if (t.includes("document")) {
    return {
      icon: FileText,
      badgeColor: "bg-amber-500",
      accentBg: "bg-amber-50 text-amber-700 border-amber-200",
      tag: "Documents",
    };
  }
  if (t.includes("application") || t.includes("applied")) {
    return {
      icon: FileText,
      badgeColor: "bg-blue-500",
      accentBg: "bg-blue-50 text-blue-700 border-blue-200",
      tag: "Application",
    };
  }
  if (t.includes("job")) {
    return {
      icon: Briefcase,
      badgeColor: "bg-indigo-500",
      accentBg: "bg-indigo-50 text-indigo-700 border-indigo-200",
      tag: "Job Update",
    };
  }
  return {
    icon: Bell,
    badgeColor: "bg-blue-600",
    accentBg: "bg-gray-100 text-gray-700 border-gray-200",
    tag: "Notification",
  };
}

function navigateToNotificationUrl(rawUrl) {
  if (!rawUrl || typeof window === "undefined") return;
  try {
    const parsed = new URL(rawUrl, window.location.origin);
    if (parsed.origin === window.location.origin) {
      const relative = parsed.pathname + parsed.search + parsed.hash;
      router.visit(relative);
    } else {
      window.open(rawUrl, "_blank", "noopener,noreferrer");
    }
  } catch (e) {
    router.visit(rawUrl);
  }
}

export default function RealtimeNotificationToast({ scope: explicitScope = null }) {
  const { props } = usePage();
  const isAdminPath =
    typeof window !== "undefined" && window.location.pathname.startsWith("/admin");

  const resolvedScope =
    explicitScope ||
    (isAdminPath
      ? props?.auth?.admin
        ? "admin"
        : null
      : props?.auth?.user
      ? "candidate"
      : props?.auth?.admin
      ? "admin"
      : null);

  const activeUser =
    resolvedScope === "admin"
      ? props?.auth?.admin
      : resolvedScope === "candidate"
      ? props?.auth?.user
      : null;

  const [activeToasts, setActiveToasts] = useState([]);
  const seenIdsRef = useRef(new Set());
  const lastSyncTimeRef = useRef(null);
  const swRegRef = useRef(null);

  const markReadRequest = useCallback(
    (id) => {
      if (!id || !resolvedScope) return;
      try {
        fetch(`/notifications/mark-read/${encodeURIComponent(id)}?scope=${resolvedScope}`, {
          method: "POST",
          headers: {
            "X-Requested-With": "XMLHttpRequest",
            "X-CSRF-TOKEN":
              document.querySelector('meta[name="csrf-token"]')?.getAttribute("content") || "",
          },
        }).catch(() => {});
      } catch (e) {}
    },
    [resolvedScope]
  );

  const dismissToast = useCallback(
    (id, shouldMarkRead = true) => {
      setActiveToasts((prev) => prev.filter((item) => item.id !== id));
      if (shouldMarkRead) {
        markReadRequest(id);
      }
    },
    [markReadRequest]
  );

  const openNotification = useCallback(
    (item) => {
      if (!item) return;
      dismissToast(item.id, true);
      if (item.action_url) {
        navigateToNotificationUrl(item.action_url);
      }
    },
    [dismissToast]
  );

  // Register lightweight native Service Worker for cross-tab Chrome notification click handling
  useEffect(() => {
    if (!activeUser || typeof window === "undefined") return;

    if ("serviceWorker" in navigator) {
      navigator.serviceWorker
        .register("/ats-sw.js")
        .then((reg) => {
          swRegRef.current = reg;
        })
        .catch(() => {});

      const onSwMessage = (event) => {
        if (event?.data?.type === "ATS_NAVIGATE" && event?.data?.url) {
          if (event.data.id) {
            markReadRequest(event.data.id);
          }
          navigateToNotificationUrl(event.data.url);
        }
      };

      navigator.serviceWorker.addEventListener("message", onSwMessage);
      return () => {
        navigator.serviceWorker.removeEventListener("message", onSwMessage);
      };
    }
  }, [Boolean(activeUser), markReadRequest]);

  // Request Chrome desktop notification permission gently on first click
  useEffect(() => {
    if (!activeUser || typeof window === "undefined" || !("Notification" in window)) return;
    if (Notification.permission === "default") {
      const handleFirstInteraction = () => {
        Notification.requestPermission().catch(() => {});
        window.removeEventListener("click", handleFirstInteraction);
      };
      window.addEventListener("click", handleFirstInteraction, { once: true });
      return () => window.removeEventListener("click", handleFirstInteraction);
    }
  }, [Boolean(activeUser)]);

  // Real-time polling across ALL Chrome tabs (including background tabs)
  useEffect(() => {
    if (!activeUser || !resolvedScope) return;
    let isMounted = true;
    let channel = null;

    if (typeof BroadcastChannel !== "undefined") {
      try {
        channel = new BroadcastChannel(`ats_live_sync_${resolvedScope}`);
        channel.onmessage = (event) => {
          if (!isMounted || !event?.data) return;
          window.dispatchEvent(
            new CustomEvent("ats:live-sync", {
              detail: { ...event.data, scope: resolvedScope },
            })
          );
        };
      } catch (e) {}
    }

    const showDesktopNotification = async (item) => {
      if (
        typeof window === "undefined" ||
        !("Notification" in window) ||
        Notification.permission !== "granted"
      ) {
        return;
      }

      const dedupeKey = `ats_os_notif_${resolvedScope}_${item.id}`;
      try {
        if (localStorage.getItem(dedupeKey)) return;
        localStorage.setItem(dedupeKey, String(Date.now()));
      } catch (e) {}

      const targetUrl = item.action_url || (resolvedScope === "admin" ? "/admin/notifications" : "/notifications");
      const options = {
        body: item.body || "",
        icon: "/favicon.ico",
        tag: `ats-${resolvedScope}-${item.id}`,
        renotify: true,
        data: { url: targetUrl, id: item.id },
      };

      try {
        if ("serviceWorker" in navigator) {
          const reg = swRegRef.current || (await navigator.serviceWorker.ready.catch(() => null));
          if (reg && typeof reg.showNotification === "function") {
            await reg.showNotification(item.title, options);
            return;
          }
        }
      } catch (e) {}

      try {
        const nativeNotif = new Notification(item.title, options);
        nativeNotif.onclick = (e) => {
          e.preventDefault();
          try {
            window.focus();
          } catch {}
          nativeNotif.close();
          openNotification({ ...item, action_url: targetUrl });
        };
      } catch (e) {}
    };

    const pollLiveNotifications = async () => {
      try {
        const params = new URLSearchParams();
        params.set("scope", resolvedScope);
        if (lastSyncTimeRef.current) {
          params.set("since", lastSyncTimeRef.current);
        }

        const res = await fetch(`/notifications/live-sync?${params.toString()}`, {
          headers: {
            Accept: "application/json",
            "X-Requested-With": "XMLHttpRequest",
          },
        });

        if (!res.ok) return;
        const data = await res.json();
        if (!isMounted || !data.success) return;

        if (data.server_time) {
          lastSyncTimeRef.current = data.server_time;
        }

        // Broadcast updated unread count + recent list to bell dropdowns and open pages
        window.dispatchEvent(
          new CustomEvent("ats:live-sync", {
            detail: { ...data, scope: resolvedScope },
          })
        );
        if (channel) {
          try {
            channel.postMessage(data);
          } catch (e) {}
        }

        const newItems = (data.notifications || []).filter(
          (item) => !seenIdsRef.current.has(item.id)
        );

        if (newItems.length > 0) {
          playLiveChime();

          newItems.forEach((item) => {
            seenIdsRef.current.add(item.id);

            // Always show desktop Chrome OS notification when tab is hidden or unfocused so ANY open Chrome tab gets it immediately
            if (typeof document !== "undefined" && (document.hidden || !document.hasFocus())) {
              showDesktopNotification(item);
            }
          });

          setActiveToasts((prev) => [...newItems, ...prev].slice(0, 3));
        }
      } catch (err) {
        // Ignore transient network errors
      }
    };

    const initialTimer = setTimeout(pollLiveNotifications, 1200);
    const interval = setInterval(pollLiveNotifications, 4500);

    const handleWakeup = () => {
      if (document.visibilityState === "visible") {
        pollLiveNotifications();
      }
    };
    window.addEventListener("focus", handleWakeup);
    document.addEventListener("visibilitychange", handleWakeup);

    return () => {
      isMounted = false;
      clearTimeout(initialTimer);
      clearInterval(interval);
      window.removeEventListener("focus", handleWakeup);
      document.removeEventListener("visibilitychange", handleWakeup);
      if (channel) {
        try {
          channel.close();
        } catch (e) {}
      }
    };
  }, [Boolean(activeUser), resolvedScope, openNotification]);

  if (!activeUser || activeToasts.length === 0) return null;

  return (
    <div
      aria-live="assertive"
      className="fixed top-4 right-4 z-[9999] flex flex-col gap-2.5 max-w-sm sm:max-w-md w-full pointer-events-none px-3 sm:px-0"
    >
      {activeToasts.map((toast) => (
        <ToastItem
          key={toast.id}
          toast={toast}
          onOpen={() => openNotification(toast)}
          onDismiss={() => dismissToast(toast.id, false)}
        />
      ))}
    </div>
  );
}

function ToastItem({ toast, onOpen, onDismiss }) {
  const cfg = getTypeConfig(toast.type);
  const Icon = cfg.icon;

  useEffect(() => {
    const timer = setTimeout(() => {
      onDismiss();
    }, 8000);
    return () => clearTimeout(timer);
  }, [toast.id, onDismiss]);

  return (
    <div
      role="button"
      tabIndex={0}
      onClick={onOpen}
      onKeyDown={(e) => {
        if (e.key === "Enter" || e.key === " ") {
          e.preventDefault();
          onOpen();
        }
      }}
      className="pointer-events-auto cursor-pointer bg-white/95 backdrop-blur-md rounded-2xl shadow-2xl border border-gray-200/80 p-3.5 relative overflow-hidden transition-all duration-300 ease-out hover:shadow-blue-500/15 hover:border-blue-300"
    >
      {/* 8-second progress bar animation */}
      <div className="absolute top-0 left-0 right-0 h-1 bg-gray-100 overflow-hidden">
        <div
          className={`h-full ${cfg.badgeColor} transition-all duration-[8000ms] ease-linear w-full`}
        />
      </div>

      <div className="flex items-start gap-3 mt-1">
        <div className={`w-9 h-9 rounded-xl ${cfg.accentBg} flex items-center justify-center shrink-0 border`}>
          <Icon className="w-4 h-4" />
        </div>

        <div className="flex-1 min-w-0 pr-1">
          <div className="flex items-center justify-between gap-1 mb-0.5">
            <span className="text-[10px] font-bold uppercase tracking-wider text-gray-500">
              {cfg.tag} • {toast.time_ago || "Just now"}
            </span>
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onDismiss();
              }}
              className="text-gray-400 hover:text-gray-600 p-0.5 rounded cursor-pointer transition"
              title="Dismiss"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          </div>

          <h4 className="text-xs font-bold text-gray-900 leading-snug line-clamp-1">
            {toast.title}
          </h4>
          <p className="text-xs text-gray-600 line-clamp-2 mt-0.5 leading-relaxed">
            {toast.body}
          </p>

          {toast.action_url && (
            <div className="mt-2 flex items-center gap-2">
              <span className="inline-flex items-center gap-1 text-[11px] font-bold text-blue-600 hover:text-blue-800 transition">
                <span>Click to Open</span>
                <ExternalLink className="w-3 h-3" />
              </span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
