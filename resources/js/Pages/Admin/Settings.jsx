import React from "react";
import SidebarLayout from "@/Components/Admin/Layout/Sidebar";
import { Head, useForm, usePage } from "@inertiajs/react";
import { Settings as SettingsIcon, MessageCircle, Globe, Save, Mail, Phone, MapPin, Smartphone } from "lucide-react";

export default function Settings({ settings = {} }) {
  const { auth } = usePage().props;
  const admin = auth?.admin;
  const perms = admin?.permissions || [];
  const canEdit = admin?.role === "super_admin" || perms.includes("edit_settings") || perms.includes("manage_settings");
  const { data, setData, put, processing, errors } = useForm({
    whatsapp_channel_url: settings.whatsapp_channel_url || "https://whatsapp.com/channel/",
    enable_whatsapp_channel: settings.enable_whatsapp_channel ?? true,
    play_store_app_url: settings.play_store_app_url || "https://play.google.com/store/apps/details?id=com.ats.service.ats",
    app_store_url: settings.app_store_url || "",
    facebook_url: settings.facebook_url || "#",
    instagram_url: settings.instagram_url || "#",
    twitter_url: settings.twitter_url || "#",
    linkedin_url: settings.linkedin_url || "#",
    site_email: settings.site_email || "support@atstechnologyhiring.com",
    site_phone: settings.site_phone || "+91 98765 43210",
    site_address: settings.site_address || "Jaipur, Rajasthan, India",
  });

  const handleSubmit = (e) => {
    e.preventDefault();
    put(route("admin.settings.update"), { preserveScroll: true });
  };

  return (
    <>
      <Head title="Website & Social Media Settings - ATS TECHNOLOGY PVT LTD" />
      <div className="p-4 sm:p-6 lg:p-8 max-w-4xl mx-auto space-y-6">
        <div className="pb-3 border-b border-gray-200">
          <h2 className="text-xl font-black text-gray-900 flex items-center gap-2">
            <SettingsIcon className="w-5 h-5 text-blue-600" />
            <span>Website Social Links &amp; WhatsApp Channel</span>
          </h2>
          <p className="text-xs text-gray-500 mt-0.5">
            Update official WhatsApp Channel URL, social media handles &amp; contact details shown across the website.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="bg-white rounded-3xl border border-gray-200 p-6 shadow-2xs space-y-5 text-xs">
          {/* WhatsApp Channel Card */}
          <div className="p-4 rounded-2xl bg-emerald-50/70 border border-emerald-200 space-y-3">
            <div className="flex items-center justify-between flex-wrap gap-2">
              <div className="flex items-center gap-2">
                <MessageCircle className="w-5 h-5 text-emerald-600" />
                <div>
                  <h3 className="text-sm font-black text-emerald-950">WhatsApp Channel Subscribe Link</h3>
                  <p className="text-[11px] text-emerald-700">Clicking the WhatsApp icon on the website opens this channel so visitors can subscribe.</p>
                </div>
              </div>
              <label className="inline-flex items-center gap-2 font-bold text-emerald-900 cursor-pointer">
                <input
                  type="checkbox"
                  checked={Boolean(data.enable_whatsapp_channel)}
                  onChange={(e) => setData("enable_whatsapp_channel", e.target.checked)}
                  className="rounded text-emerald-600"
                />
                <span>Show WhatsApp Channel Button</span>
              </label>
            </div>
            <div>
              <label className="block font-bold text-emerald-900 mb-1">WhatsApp Channel URL</label>
              <input
                type="text"
                value={data.whatsapp_channel_url}
                onChange={(e) => setData("whatsapp_channel_url", e.target.value)}
                placeholder="https://whatsapp.com/channel/0029Va..."
                className="w-full px-3.5 py-2.5 border border-emerald-300 rounded-xl bg-white focus:ring-2 focus:ring-emerald-500 outline-none"
              />
              {errors.whatsapp_channel_url && <p className="text-rose-600 mt-1">{errors.whatsapp_channel_url}</p>}
            </div>
          </div>

          {/* Play Store & Mobile App Links */}
          <div className="p-4 rounded-2xl bg-blue-50/70 border border-blue-200 space-y-3">
            <div className="flex items-center gap-2">
              <Smartphone className="w-5 h-5 text-blue-600" />
              <div>
                <h3 className="text-sm font-black text-blue-950">Mobile App &amp; Play Store URL</h3>
                <p className="text-[11px] text-blue-700">
                  Used on the website Mobile App page and automatically appended with referral code (<code className="font-mono">&amp;referrer=CODE</code>) when Admins/Team share Play Store links.
                </p>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block font-bold text-blue-900 mb-1">Google Play Store App URL</label>
                <input
                  type="url"
                  value={data.play_store_app_url}
                  onChange={(e) => setData("play_store_app_url", e.target.value)}
                  placeholder="https://play.google.com/store/apps/details?id=com.ats.service.ats"
                  className="w-full px-3.5 py-2.5 border border-blue-300 rounded-xl bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                />
                {errors.play_store_app_url && <p className="text-rose-600 mt-1">{errors.play_store_app_url}</p>}
              </div>
              <div>
                <label className="block font-bold text-blue-900 mb-1">Apple App Store URL (Optional)</label>
                <input
                  type="url"
                  value={data.app_store_url}
                  onChange={(e) => setData("app_store_url", e.target.value)}
                  placeholder="https://apps.apple.com/app/..."
                  className="w-full px-3.5 py-2.5 border border-blue-300 rounded-xl bg-white focus:ring-2 focus:ring-blue-500 outline-none"
                />
                {errors.app_store_url && <p className="text-rose-600 mt-1">{errors.app_store_url}</p>}
              </div>
            </div>
          </div>

          {/* Social Links */}
          <div className="space-y-3">
            <h3 className="text-sm font-black text-gray-900 flex items-center gap-1.5">
              <Globe className="w-4 h-4 text-blue-600" />
              <span>Social Media Links (Footer Icons)</span>
            </h3>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
              <div>
                <label className="block font-bold text-gray-700 mb-1">Facebook URL</label>
                <input type="text" value={data.facebook_url} onChange={(e) => setData("facebook_url", e.target.value)} placeholder="https://facebook.com/..." className="w-full px-3 py-2 border border-gray-200 rounded-xl" />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Instagram URL</label>
                <input type="text" value={data.instagram_url} onChange={(e) => setData("instagram_url", e.target.value)} placeholder="https://instagram.com/..." className="w-full px-3 py-2 border border-gray-200 rounded-xl" />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">Twitter / X URL</label>
                <input type="text" value={data.twitter_url} onChange={(e) => setData("twitter_url", e.target.value)} placeholder="https://x.com/..." className="w-full px-3 py-2 border border-gray-200 rounded-xl" />
              </div>
              <div>
                <label className="block font-bold text-gray-700 mb-1">LinkedIn URL</label>
                <input type="text" value={data.linkedin_url} onChange={(e) => setData("linkedin_url", e.target.value)} placeholder="https://linkedin.com/company/..." className="w-full px-3 py-2 border border-gray-200 rounded-xl" />
              </div>
            </div>
          </div>

          {/* Contact Info */}
          <div className="space-y-3 pt-2 border-t border-gray-100">
            <h3 className="text-sm font-black text-gray-900">Contact Details (Footer)</h3>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3.5">
              <div>
                <label className="font-bold text-gray-700 mb-1 flex items-center gap-1"><Mail className="w-3.5 h-3.5 text-blue-600" /> Support Email</label>
                <input type="email" value={data.site_email} onChange={(e) => setData("site_email", e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded-xl" />
              </div>
              <div>
                <label className="font-bold text-gray-700 mb-1 flex items-center gap-1"><Phone className="w-3.5 h-3.5 text-blue-600" /> Support Phone</label>
                <input type="text" value={data.site_phone} onChange={(e) => setData("site_phone", e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded-xl" />
              </div>
              <div>
                <label className="font-bold text-gray-700 mb-1 flex items-center gap-1"><MapPin className="w-3.5 h-3.5 text-blue-600" /> Address</label>
                <input type="text" value={data.site_address} onChange={(e) => setData("site_address", e.target.value)} className="w-full px-3 py-2 border border-gray-200 rounded-xl" />
              </div>
            </div>
          </div>

          <div className="flex justify-end pt-3 border-t border-gray-100">
            {canEdit ? (
              <button
                type="submit"
                disabled={processing}
                className="inline-flex items-center gap-2 px-5 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl font-bold shadow-sm cursor-pointer disabled:opacity-50"
              >
                <Save className="w-4 h-4" />
                <span>{processing ? "Saving..." : "Save Website Settings"}</span>
              </button>
            ) : (
              <span className="text-xs font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-3 py-1.5 rounded-xl">
                Read-Only Access (Edit permission required to save changes)
              </span>
            )}
          </div>
        </form>
      </div>
    </>
  );
}

Settings.layout = (page) => <SidebarLayout>{page}</SidebarLayout>;
