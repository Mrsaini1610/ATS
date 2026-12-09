self.addEventListener("install", () => {
  self.skipWaiting();
});

self.addEventListener("activate", (event) => {
  event.waitUntil(self.clients.claim());
});

self.addEventListener("notificationclick", (event) => {
  event.notification.close();

  const rawUrl = event.notification?.data?.url || "/admin/notifications";
  let targetUrl = rawUrl;
  try {
    targetUrl = new URL(rawUrl, self.location.origin).href;
  } catch (e) {
    targetUrl = self.location.origin + "/admin/notifications";
  }

  const notifId = event.notification?.data?.id || null;

  event.waitUntil(
    self.clients.matchAll({ type: "window", includeUncontrolled: true }).then(async (clientList) => {
      const isTargetAdmin = targetUrl.includes("/admin");
      const preferredClient =
        clientList.find((c) => {
          try {
            const p = new URL(c.url).pathname;
            return isTargetAdmin ? p.startsWith("/admin") : !p.startsWith("/admin");
          } catch {
            return false;
          }
        }) || clientList[0];

      if (preferredClient) {
        try {
          if ("focus" in preferredClient) {
            await preferredClient.focus();
          }
          preferredClient.postMessage({
            type: "ATS_NAVIGATE",
            url: targetUrl,
            id: notifId,
          });
          return;
        } catch (err) {
          // Fallback below
        }
      }

      if (self.clients.openWindow) {
        return self.clients.openWindow(targetUrl);
      }
    })
  );
});
