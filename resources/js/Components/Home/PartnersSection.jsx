import { Building2, ExternalLink, Sparkles } from "lucide-react";

export default function PartnersSection({ partners = [] }) {
  if (!Array.isArray(partners) || partners.length === 0) {
    return null;
  }

  return (
    <section className="my-8 bg-white rounded-3xl p-6 sm:p-8 border border-slate-200/80 shadow-2xs">
      <div className="text-center max-w-2xl mx-auto mb-6">
        <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-blue-50 border border-blue-200 text-blue-700 text-[11px] font-bold mb-2">
          <Sparkles className="w-3.5 h-3.5" />
          <span>Trusted Hiring Network</span>
        </div>
        <h2 className="text-lg sm:text-xl font-extrabold text-slate-900">ATS Partners</h2>
        <p className="text-xs sm:text-sm text-slate-500 mt-1">
          Proudly collaborating with leading companies &amp; recruitment partners across India
        </p>
      </div>

      <div className="grid grid-cols-2 sm:grid-cols-3 md:grid-cols-4 lg:grid-cols-6 gap-3.5">
        {partners.map((partner) => {
          const Wrapper = partner.website_url ? "a" : "div";
          const wrapperProps = partner.website_url
            ? { href: partner.website_url, target: "_blank", rel: "noopener noreferrer" }
            : {};

          return (
            <Wrapper
              key={partner.uuid || partner.name}
              {...wrapperProps}
              className="group flex flex-col items-center justify-center p-4 rounded-2xl bg-slate-50/70 hover:bg-white border border-slate-200/80 hover:border-blue-300 hover:shadow-md transition-all text-center gap-2.5"
            >
              <div className="w-16 h-12 flex items-center justify-center overflow-hidden rounded-xl bg-white border border-slate-100 p-1.5 shadow-2xs">
                {partner.logo ? (
                  <img
                    src={partner.logo}
                    alt={partner.name}
                    className="max-h-full max-w-full object-contain group-hover:scale-105 transition-transform"
                  />
                ) : (
                  <Building2 className="w-6 h-6 text-blue-600" />
                )}
              </div>
              <div className="w-full">
                <p className="text-xs font-bold text-slate-800 group-hover:text-blue-700 truncate flex items-center justify-center gap-1">
                  <span className="truncate">{partner.name}</span>
                  {partner.website_url && <ExternalLink className="w-2.5 h-2.5 shrink-0 opacity-60" />}
                </p>
              </div>
            </Wrapper>
          );
        })}
      </div>
    </section>
  );
}
