import React, { useEffect, useRef } from 'react';
import Header from '@/Components/Layout/Header';
import Footer from '@/Components/Layout/Footer';
import SingleSessionModal from '@/Components/Common/SingleSessionModal';
import { Toaster } from 'react-hot-toast';
import { usePage, router } from '@inertiajs/react';
import { useAlerts } from '@/Components/Alerts';

export default function HomepageLayout({ children, hideFooter = false }) {
    const { props } = usePage();
    const { successAlert, errorAlert, warningAlert, infoAlert } = useAlerts();
    const lastFlashKeyRef = useRef(null);

    useEffect(() => {
        // Enforce ATS royal blue light theme across candidate portal
        if (typeof window !== 'undefined') {
            document.documentElement.classList.remove('dark');
            if (localStorage.getItem('theme') === 'dark') {
                localStorage.setItem('theme', 'light');
            }
        }
    }, []);

    const showFlash = (flash) => {
        if (!flash) return;
        const msg = flash.success || flash.error || flash.warning || flash.info;
        if (!msg) return;
        const key = flash._key || `${msg}_${flash.success ? 's' : flash.error ? 'e' : 'i'}`;
        if (lastFlashKeyRef.current === key) return;
        lastFlashKeyRef.current = key;
        const actionUrl = flash.action_url || flash.document_upload_url || null;
        if (flash.success) successAlert(flash.success, 'top-right', 4000, actionUrl);
        if (flash.error) errorAlert(flash.error, 'top-right', 4000);
        if (flash.warning) warningAlert(flash.warning, 'top-right', 4000, actionUrl);
        if (flash.info) infoAlert(flash.info, 'top-right', 4000, actionUrl);
    };

    useEffect(() => {
        showFlash(props?.flash);
    }, [props?.flash?._key, props?.flash?.success, props?.flash?.error]);

    useEffect(() => {
        const unregister = router.on('success', (event) => {
            showFlash(event.detail?.page?.props?.flash);
        });
        return () => unregister();
    }, [successAlert, errorAlert, warningAlert, infoAlert]);

    const siteSettings = props?.siteSettings || {};
    const waChannelUrl = siteSettings.whatsapp_channel_url || "https://whatsapp.com/channel/";
    const showWaFloating = siteSettings.enable_whatsapp_channel !== false && Boolean(waChannelUrl);

    return (
        <div className="min-h-screen flex flex-col bg-[#f8fafc] text-gray-900 antialiased w-full overflow-x-clip">
            <Toaster position="top-right" reverseOrder={false} gutter={8} />
            <SingleSessionModal />
            <Header />
            <main className="flex-1 flex flex-col w-full">{children}</main>
            {showWaFloating && (
                <a
                    href={waChannelUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    title="Subscribe to ATS WhatsApp Channel for instant Job Alerts"
                    className="fixed bottom-5 right-4 sm:right-6 z-40 inline-flex items-center gap-2 px-3.5 py-2.5 rounded-full bg-[#25D366] hover:bg-[#1ebe5d] text-white text-xs font-extrabold shadow-lg shadow-emerald-600/30 transition-transform hover:scale-105"
                >
                    <svg className="w-4 h-4 fill-current shrink-0" viewBox="0 0 24 24" aria-hidden="true">
                        <path d="M12.03 2C6.5 2 2 6.48 2 12c0 1.82.49 3.6 1.41 5.15L2 22l4.98-1.36A9.97 9.97 0 0 0 12.03 22C17.56 22 22 17.52 22 12S17.56 2 12.03 2Zm5.84 14.12c-.25.7-1.45 1.34-2 1.42-.52.08-1.18.11-1.91-.12-.44-.14-1.01-.33-1.74-.64-3.06-1.32-5.06-4.41-5.21-4.61-.15-.2-1.24-1.65-1.24-3.15s.78-2.23 1.06-2.54c.28-.3.61-.38.82-.38.2 0 .41 0 .59.01.19.01.44-.07.69.53.25.61.86 2.1.94 2.25.08.15.13.33.03.53-.1.2-.15.33-.3.51-.15.18-.32.4-.46.54-.15.15-.31.32-.13.62.18.3.79 1.31 1.7 2.12 1.17 1.04 2.15 1.36 2.45 1.52.3.15.48.13.66-.08.18-.2.76-.88.96-1.18.2-.3.41-.25.69-.15.28.1 1.78.84 2.08.99.3.15.51.23.58.35.08.13.08.73-.17 1.43Z" />
                    </svg>
                    {/* <span className="hidden sm:inline">WhatsApp Channel</span> */}
                </a>
            )}
            {!hideFooter && <Footer />}
        </div>
    );
}
