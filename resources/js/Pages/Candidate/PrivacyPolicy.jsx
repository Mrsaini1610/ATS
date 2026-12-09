import React from "react";
import { Head, Link } from "@inertiajs/react";
import HomepageLayout from "@/Layouts/HomepageLayout";
import {
  ShieldCheck,
  ShieldAlert,
  Lock,
  Eye,
  FileText,
  UserCheck,
  Database,
  Mail,
  ArrowRight,
  CheckCircle2,
  AlertTriangle,
  Scale,
  Briefcase,
  Building2,
  Users,
} from "lucide-react";

export default function PrivacyPolicy() {
  const effectiveDate = "1 December 2026";

  const sections = [
    { id: "about-ats", title: "1. About ATS TECHNOLOGY PVT LTD" },
    { id: "zero-fee", title: "2. Zero-Fee Recruitment Policy" },
    { id: "privacy-data", title: "3. Candidate Privacy & Data Protection" },
    { id: "third-party-fraud", title: "4. Third-Party Fraud & Payment Policy" },
    { id: "employee-registration", title: "5. Employee & Recruiter Registration" },
    { id: "code-of-conduct", title: "6. Employee Code of Conduct" },
    { id: "candidate-support", title: "7. Candidate Support & Assistance" },
    { id: "data-sharing", title: "8. Data Sharing & Confidentiality" },
    { id: "data-security", title: "9. Data Security & Storage" },
    { id: "candidate-rights", title: "10. Candidate Rights" },
    { id: "complaint-redressal", title: "11. Complaint & Grievance Redressal" },
    { id: "legal-compliance", title: "12. Legal Compliance" },
    { id: "policy-updates", title: "13. Policy Updates" },
    { id: "final-declaration", title: "14. Final Declaration" },
  ];

  return (
    <HomepageLayout>
      <Head>
        <title>Privacy Policy, Zero-Fee Recruitment & Candidate Protection | ATS TECHNOLOGY PVT LTD</title>
        <meta
          name="description"
          content="Read ATS TECHNOLOGY PVT LTD Privacy Policy, Zero-Fee Recruitment & Candidate Protection Policy owned and managed by ATS TECHNOLOGY PVT LTD. No fees, no fraud, complete privacy."
        />
        <meta
          name="keywords"
          content="ATS TECHNOLOGY PVT LTD privacy policy, ATS TECHNOLOGY PVT LTD, zero-fee recruitment policy, candidate protection policy India, data privacy ATS"
        />
      </Head>

      <div className="bg-slate-50/50 min-h-screen pb-16">
        {/* Hero Section */}
        <section className="bg-gradient-to-br from-blue-700 via-blue-800 to-indigo-900 text-white py-12 sm:py-16 px-4 sm:px-6 lg:px-8 relative overflow-hidden">
          <div className="max-w-4xl mx-auto text-center relative z-10">
            <div className="inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full bg-white/15 backdrop-blur-md text-white text-xs sm:text-sm font-semibold mb-4 border border-white/20">
              <ShieldCheck className="w-4 h-4 text-emerald-300" />
              <span>ATS TECHNOLOGY PVT LTD</span>
            </div>
            <h1 className="text-2xl sm:text-4xl lg:text-5xl font-black tracking-tight mb-3 leading-tight">
              Privacy Policy, Zero-Fee Recruitment &amp; Candidate Protection Policy
            </h1>
            <p className="text-blue-100 text-sm sm:text-base max-w-2xl mx-auto leading-relaxed">
              NO FEES. NO FRAUD. NO DATA MISUSE. COMPLETE PRIVACY.
            </p>
            <div className="mt-5 inline-flex flex-wrap items-center justify-center gap-x-5 gap-y-1.5 text-xs text-blue-200 bg-white/10 backdrop-blur-xs px-4 py-2 rounded-xl border border-white/15">
              <span>
                Owned &amp; Managed By: <strong className="text-white">ATS TECHNOLOGY PVT LTD</strong>
              </span>
              <span className="hidden sm:inline text-blue-300/60">•</span>
              <span>
                Effective Date: <strong className="text-white">{effectiveDate}</strong>
              </span>
            </div>
          </div>

          <div className="absolute -bottom-20 -right-20 w-72 h-72 bg-white/5 rounded-full blur-3xl pointer-events-none" />
        </section>

        {/* Content Section */}
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-10 sm:py-12">
          <div className="grid grid-cols-1 lg:grid-cols-4 gap-8">
            {/* Left Column: Sticky Table of Contents */}
            <div className="hidden lg:block lg:col-span-1">
              <div className="sticky top-24 bg-white rounded-2xl border border-gray-100 p-5 shadow-xs">
                <h3 className="text-xs font-bold uppercase tracking-wider text-gray-400 mb-3.5">
                  Quick Navigation
                </h3>
                <nav className="space-y-1">
                  {sections.map((sec) => (
                    <a
                      key={sec.id}
                      href={`#${sec.id}`}
                      className="block text-xs font-medium text-gray-600 hover:text-blue-600 hover:bg-blue-50/60 rounded-lg px-2.5 py-1.5 transition-colors"
                    >
                      {sec.title}
                    </a>
                  ))}
                </nav>
                <div className="mt-6 pt-5 border-t border-gray-100 text-center">
                  <p className="text-xs text-gray-500 mb-2">Report fraud or privacy concern?</p>
                  <Link
                    href="/contact"
                    className="inline-flex items-center gap-1.5 text-xs font-bold text-blue-600 hover:text-blue-700"
                  >
                    <span>Contact Support</span>
                    <ArrowRight className="w-3.5 h-3.5" />
                  </Link>
                </div>
              </div>
            </div>

            {/* Right Column: Policy Document Body */}
            <div className="lg:col-span-3 space-y-8 bg-white rounded-3xl border border-gray-100 p-6 sm:p-10 shadow-xs leading-relaxed text-gray-700 text-sm sm:text-base">
              {/* Company Details Header Card */}
              <div className="bg-slate-50 rounded-2xl border border-slate-200/80 p-5 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs sm:text-sm">
                <p>
                  <strong className="text-gray-900">Owned &amp; Managed By:</strong> ATS TECHNOLOGY PVT LTD
                </p>
                <p>
                  <strong className="text-gray-900">Policy Effective Date:</strong> {effectiveDate}
                </p>
                <p>
                  <strong className="text-gray-900">Website:</strong>{" "}
                  <a
                    href="https://www.atstechnologyhiring.com"
                    className="text-blue-600 underline font-semibold"
                  >
                    www.atstechnologyhiring.com
                  </a>
                </p>
                <p>
                  <strong className="text-gray-900">Official Email:</strong>{" "}
                  <a
                    href="mailto:support@atstechnologyhiring.com"
                    className="text-blue-600 underline font-semibold"
                  >
                    support@atstechnologyhiring.com
                  </a>
                </p>
                <p className="sm:col-span-2">
                  <strong className="text-gray-900">Registered Office:</strong> ATS TECHNOLOGY PVT LTD, 1st Floor, Shree Govind Nagar 1st, Niwaru Road, Jhotwara, Jaipur 302012, Rajasthan, India
                </p>
              </div>

              {/* 1. About ATS TECHNOLOGY PVT LTD */}
              <section id="about-ats" className="scroll-mt-28">
                <div className="flex items-center gap-2.5 mb-3 text-blue-600">
                  <FileText className="w-5 h-5 shrink-0" />
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                    1. About ATS TECHNOLOGY PVT LTD
                  </h2>
                </div>
                <p className="mb-3">
                  <strong>ATS TECHNOLOGY PVT LTD</strong> is an online job and recruitment platform operated by <strong>ATS TECHNOLOGY PVT LTD</strong>.
                </p>
                <p className="mb-3">
                  Our primary objective is to connect job seekers with genuine employment opportunities and provide professional recruitment support to candidates throughout the hiring process.
                </p>
                <p className="mb-3">
                  We believe that every candidate deserves equal opportunities, respect, transparency, privacy, and fair treatment. Our platform is committed to providing recruitment assistance without charging candidates any registration fee, job application fee, interview fee, or joining fee.
                </p>
                <div className="bg-blue-50 border border-blue-200 rounded-2xl p-4 text-blue-900 font-bold text-xs sm:text-sm tracking-wide uppercase text-center">
                  OUR COMMITMENT: NO FEES. NO FRAUD. NO DATA MISUSE. COMPLETE PRIVACY.
                </div>
              </section>

              <hr className="border-gray-100" />

              {/* 2. Zero-Fee Recruitment Policy */}
              <section id="zero-fee" className="scroll-mt-28">
                <div className="flex items-center gap-2.5 mb-3 text-emerald-600">
                  <ShieldCheck className="w-5 h-5 shrink-0" />
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                    2. Zero-Fee Recruitment Policy – No Charges From Candidates
                  </h2>
                </div>
                <p className="mb-3">
                  <strong>ATS TECHNOLOGY PVT LTD</strong> follows a strict Zero-Fee Recruitment Policy. <strong>ATS TECHNOLOGY PVT LTD</strong> does not charge candidates any money for:
                </p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-1 mb-4 text-sm">
                  {[
                    "Registration on ATS TECHNOLOGY PVT LTD.",
                    "Creating a candidate profile.",
                    "Applying for job opportunities.",
                    "Interview scheduling.",
                    "Job placement assistance.",
                    "Selection or offer letter processing.",
                    "Joining or onboarding.",
                    "Recruitment-related support.",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <p className="mb-4 text-sm">
                  No candidate is required to pay any amount to ATS TECHNOLOGY PVT LTD or its authorized recruitment representatives for obtaining employment through ATS TECHNOLOGY PVT LTD.
                </p>
                <div className="bg-amber-50 border border-amber-200 rounded-2xl p-5 text-amber-950">
                  <p className="font-bold mb-1 flex items-center gap-2 text-sm sm:text-base">
                    <AlertTriangle className="w-4 h-4 text-amber-600 shrink-0" />
                    <span>Important Notice</span>
                  </p>
                  <p className="text-xs sm:text-sm text-amber-900 leading-relaxed">
                    If any individual, employee, recruiter, consultant, agent, or third-party company demands money from a candidate in the name of ATS TECHNOLOGY PVT LTD, the candidate should immediately report the incident to our official complaint department. We will investigate such complaints and take strict disciplinary and legal action wherever appropriate.
                  </p>
                </div>
              </section>

              <hr className="border-gray-100" />

              {/* 3. Candidate Privacy & Data Protection */}
              <section id="privacy-data" className="scroll-mt-28">
                <div className="flex items-center gap-2.5 mb-3 text-blue-600">
                  <Database className="w-5 h-5 shrink-0" />
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                    3. Candidate Privacy and Data Protection Policy
                  </h2>
                </div>
                <p className="mb-3">
                  We consider candidate privacy a top priority. We collect personal information only for genuine recruitment, employment, verification, communication, and other disclosed purposes. The information may include:
                </p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-1 mb-5 text-sm">
                  {[
                    "Full Name",
                    "Mobile Number",
                    "Email Address",
                    "Current Residential Address",
                    "Preferred Job Location",
                    "Educational Qualifications",
                    "Work Experience",
                    "Resume / CV",
                    "Professional Skills",
                    "Employment History",
                    "Profile Photograph, if provided",
                    "Identification and verification documents, where necessary",
                  ].map((field) => (
                    <li key={field} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                      <span>{field}</span>
                    </li>
                  ))}
                </ul>
                <p className="font-semibold text-gray-900 mb-2">We assure candidates that:</p>
                <ol className="list-decimal pl-5 space-y-1.5 text-sm mb-4">
                  <li>Their personal information will not be sold.</li>
                  <li>Their information will not be misused for personal or commercial purposes.</li>
                  <li>Their documents will not be shared with unauthorized individuals.</li>
                  <li>Their information will only be accessed by authorized personnel for legitimate purposes.</li>
                  <li>Candidate data will be protected through reasonable security measures.</li>
                  <li>Candidate information will only be shared with relevant employers or authorized recruitment partners when necessary for recruitment and in accordance with applicable privacy requirements.</li>
                </ol>
                <p className="text-sm font-medium text-gray-800">
                  ATS TECHNOLOGY PVT LTD strictly prohibits unauthorized access, copying, selling, forwarding, or misuse of candidate information.
                </p>
              </section>

              <hr className="border-gray-100" />

              {/* 4. Third-Party Fraud and Unauthorized Payment Policy */}
              <section id="third-party-fraud" className="scroll-mt-28">
                <div className="flex items-center gap-2.5 mb-3 text-red-600">
                  <ShieldAlert className="w-5 h-5 shrink-0" />
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                    4. Third-Party Fraud and Unauthorized Payment Policy
                  </h2>
                </div>
                <p className="mb-3">
                  ATS TECHNOLOGY PVT LTD does not authorize any third-party company, individual, recruitment agent, consultant, or business partner to collect money from candidates in exchange for jobs. Any third party found involved in the following activities may face strict action:
                </p>
                <ul className="space-y-2 pl-2 text-sm mb-4">
                  {[
                    "Demanding money from candidates for job opportunities.",
                    "Collecting registration or placement fees without authorization.",
                    "Providing fake job offers.",
                    "Misguiding candidates regarding salary, job location, or employment conditions.",
                    "Misusing candidate documents or personal information.",
                    "Using the name, logo, or identity of ATS TECHNOLOGY PVT LTD without authorization.",
                    "Promising guaranteed employment in exchange for money.",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <AlertTriangle className="w-4 h-4 text-red-500 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <p className="text-sm mb-2">
                  ATS TECHNOLOGY PVT LTD reserves the right to investigate such complaints, suspend or terminate business relationships, report suspected unlawful activities to the appropriate authorities, and initiate legal proceedings wherever justified.
                </p>
                <p className="text-sm font-semibold text-gray-900">
                  ATS TECHNOLOGY PVT LTD will not tolerate any activity that exploits job seekers financially.
                </p>
              </section>

              <hr className="border-gray-100" />

              {/* 5. Employee and Recruiter Registration Policy */}
              <section id="employee-registration" className="scroll-mt-28">
                <div className="flex items-center gap-2.5 mb-3 text-blue-600">
                  <Building2 className="w-5 h-5 shrink-0" />
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                    5. Employee and Recruiter Registration Policy
                  </h2>
                </div>
                <p className="mb-4">
                  Every employee, recruiter, field executive, hiring executive, team leader, consultant, or authorized representative working under ATS TECHNOLOGY PVT LTD must complete the prescribed registration and verification process. The company may collect the following information:
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 mb-4">
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
                    <h4 className="font-bold text-gray-900 text-sm mb-2">Personal Information</h4>
                    <ul className="space-y-1 text-xs sm:text-sm text-gray-600 list-disc pl-4">
                      <li>Full Name</li>
                      <li>Father&rsquo;s / Guardian&rsquo;s Name, where required</li>
                      <li>Mobile Number</li>
                      <li>Email Address</li>
                      <li>Date of Birth, where necessary</li>
                      <li>Photograph</li>
                    </ul>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
                    <h4 className="font-bold text-gray-900 text-sm mb-2">Professional Information</h4>
                    <ul className="space-y-1 text-xs sm:text-sm text-gray-600 list-disc pl-4">
                      <li>Employee ID &amp; Designation</li>
                      <li>Department &amp; Reporting Manager</li>
                      <li>Date of Joining &amp; Employment Status</li>
                      <li>Work Location</li>
                      <li>Official Contact Details</li>
                    </ul>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
                    <h4 className="font-bold text-gray-900 text-sm mb-2">Address Verification</h4>
                    <ul className="space-y-1 text-xs sm:text-sm text-gray-600 list-disc pl-4">
                      <li>Current Residential Address</li>
                      <li>Permanent Address, where required</li>
                      <li>Address Proof Document</li>
                      <li>Verification Status &amp; Verification Date</li>
                    </ul>
                  </div>
                  <div className="p-4 rounded-2xl bg-slate-50 border border-slate-200/70">
                    <h4 className="font-bold text-gray-900 text-sm mb-2">Identity Verification</h4>
                    <ul className="space-y-1 text-xs sm:text-sm text-gray-600 list-disc pl-4">
                      <li>Government-issued identity proof, where necessary</li>
                      <li>Other employment verification documents, where required</li>
                    </ul>
                  </div>
                </div>
                <p className="text-sm mb-2">
                  The company will collect and process this information for legitimate employment, identity verification, security, administration, and compliance purposes. Address and identity verification will be conducted through appropriate authorized procedures and with the required notice, consent, and safeguards.
                </p>
                <p className="text-sm font-medium text-gray-800">
                  Employee personal information and residential addresses will remain confidential and will not be publicly displayed on ATS TECHNOLOGY PVT LTD.
                </p>
              </section>

              <hr className="border-gray-100" />

              {/* 6. Employee Code of Conduct and Zero-Tolerance Policy */}
              <section id="code-of-conduct" className="scroll-mt-28">
                <div className="flex items-center gap-2.5 mb-3 text-blue-600">
                  <Users className="w-5 h-5 shrink-0" />
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                    6. Employee Code of Conduct and Zero-Tolerance Policy
                  </h2>
                </div>
                <p className="mb-3">
                  Every employee and representative associated with ATS TECHNOLOGY PVT LTD must maintain professional behaviour and ethical standards while communicating with candidates. The following activities are strictly prohibited:
                </p>
                <ol className="list-decimal pl-5 space-y-1.5 text-sm mb-4">
                  <li>Asking candidates for money or personal financial benefits.</li>
                  <li>Misguiding candidates about job opportunities.</li>
                  <li>Providing false information regarding salary, incentives, or job responsibilities.</li>
                  <li>Misbehaving with candidates through calls, messages, or in-person communication.</li>
                  <li>Harassing or threatening candidates.</li>
                  <li>Misusing candidate documents or personal information.</li>
                  <li>Making unauthorized promises in the name of ATS TECHNOLOGY PVT LTD.</li>
                  <li>Sharing candidate data with unauthorized persons.</li>
                </ol>
                <div className="bg-red-50/70 border border-red-200 rounded-2xl p-5">
                  <h4 className="font-bold text-red-950 text-sm mb-2">Strict Action Against Misconduct</h4>
                  <p className="text-xs sm:text-sm text-red-900 mb-2">
                    If any employee, recruiter, or representative of ATS TECHNOLOGY PVT LTD is found involved in fraud, harassment, financial misconduct, misguidance, or data misuse, the company may take the following actions:
                  </p>
                  <ul className="list-disc pl-5 space-y-1 text-xs sm:text-sm text-red-900">
                    <li>Immediate investigation.</li>
                    <li>Suspension of the concerned employee or representative, where appropriate.</li>
                    <li>Termination of employment or authorization, subject to applicable law and due process.</li>
                    <li>Recovery of losses where legally justified.</li>
                    <li>Reporting the incident to the appropriate law enforcement authorities.</li>
                    <li>Initiating civil or criminal legal proceedings wherever applicable.</li>
                  </ul>
                  <p className="text-xs sm:text-sm font-bold text-red-950 mt-3">
                    ATS TECHNOLOGY PVT LTD follows a strict zero-tolerance approach towards misconduct against candidates.
                  </p>
                </div>
              </section>

              <hr className="border-gray-100" />

              {/* 7. Candidate Support and Recruitment Assistance */}
              <section id="candidate-support" className="scroll-mt-28">
                <div className="flex items-center gap-2.5 mb-3 text-blue-600">
                  <Briefcase className="w-5 h-5 shrink-0" />
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                    7. Candidate Support and Recruitment Assistance
                  </h2>
                </div>
                <p className="mb-3">
                  ATS TECHNOLOGY PVT LTD is committed to providing genuine recruitment assistance to job seekers. Our support may include:
                </p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-1 mb-4 text-sm">
                  {[
                    "Job opportunity information.",
                    "Candidate registration assistance.",
                    "Resume and profile assistance.",
                    "Interview coordination.",
                    "Employer communication.",
                    "Joining-related guidance.",
                    "Recruitment process updates.",
                    "Assistance with recruitment-related complaints.",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-blue-600 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <p className="text-sm">
                  We aim to provide transparent information about job roles, salary structures, working locations, eligibility criteria, and other employment conditions based on information received from employers. Final selection and employment decisions remain with the concerned employer.
                </p>
              </section>

              <hr className="border-gray-100" />

              {/* 8. Data Sharing and Confidentiality */}
              <section id="data-sharing" className="scroll-mt-28">
                <div className="flex items-center gap-2.5 mb-3 text-blue-600">
                  <Eye className="w-5 h-5 shrink-0" />
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                    8. Data Sharing and Confidentiality
                  </h2>
                </div>
                <p className="mb-3">
                  ATS TECHNOLOGY PVT LTD does not sell or rent candidate or employee personal information. Personal information may be shared only where necessary for legitimate and disclosed purposes, such as:
                </p>
                <ul className="space-y-1.5 pl-5 list-disc text-sm mb-3">
                  <li>Recruitment and job applications.</li>
                  <li>Employer verification and candidate selection.</li>
                  <li>Authorized background verification.</li>
                  <li>Essential technology and service operations.</li>
                  <li>Legal or regulatory requirements.</li>
                </ul>
                <p className="text-sm">
                  We take reasonable steps to ensure that authorized partners and service providers handle personal information responsibly. No employee or recruiter is permitted to download, copy, transfer, sell, or distribute candidate databases for unauthorized purposes.
                </p>
              </section>

              <hr className="border-gray-100" />

              {/* 9. Data Security and Storage */}
              <section id="data-security" className="scroll-mt-28">
                <div className="flex items-center gap-2.5 mb-3 text-blue-600">
                  <Lock className="w-5 h-5 shrink-0" />
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                    9. Data Security and Storage
                  </h2>
                </div>
                <p className="mb-3">
                  ATS TECHNOLOGY PVT LTD takes reasonable technical and organizational measures to protect personal and professional information. These measures may include:
                </p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-2 pl-1 mb-3 text-sm">
                  {[
                    "Restricted account access.",
                    "Authorized login credentials.",
                    "Data access controls.",
                    "Secure document storage.",
                    "Password protection.",
                    "Security monitoring.",
                    "Internal confidentiality procedures.",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <p className="text-sm">
                  Personal information will be retained only for the period necessary for the stated purposes or as required by applicable laws.
                </p>
              </section>

              <hr className="border-gray-100" />

              {/* 10. Candidate Rights */}
              <section id="candidate-rights" className="scroll-mt-28">
                <div className="flex items-center gap-2.5 mb-3 text-blue-600">
                  <UserCheck className="w-5 h-5 shrink-0" />
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                    10. Candidate Rights
                  </h2>
                </div>
                <p className="mb-3">
                  Every candidate using ATS TECHNOLOGY PVT LTD may, subject to applicable laws:
                </p>
                <ul className="space-y-1.5 pl-5 list-disc text-sm mb-3">
                  <li>Request access to their personal information.</li>
                  <li>Request correction of incorrect information.</li>
                  <li>Update their contact details.</li>
                  <li>Request deletion of their account and personal information, where legally permissible.</li>
                  <li>Withdraw consent for optional data processing.</li>
                  <li>Report unauthorized use of personal information.</li>
                  <li>Raise complaints regarding fraudulent recruitment practices.</li>
                  <li>Request information about how their personal data is being used.</li>
                </ul>
                <p className="text-sm">
                  We will process such requests in accordance with applicable legal requirements.
                </p>
              </section>

              <hr className="border-gray-100" />

              {/* 11. Complaint and Grievance Redressal */}
              <section id="complaint-redressal" className="scroll-mt-28">
                <div className="flex items-center gap-2.5 mb-3 text-blue-600">
                  <Mail className="w-5 h-5 shrink-0" />
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                    11. Complaint and Grievance Redressal
                  </h2>
                </div>
                <p className="mb-3">
                  If any candidate experiences fraud, harassment, unauthorized payment demands, misleading job information, or misuse of personal information, they may contact ATS TECHNOLOGY PVT LTD through the official complaint channels.
                </p>
                <p className="font-semibold text-gray-900 text-sm mb-2">Complaint Categories:</p>
                <ul className="grid grid-cols-1 sm:grid-cols-2 gap-1.5 pl-5 list-disc text-sm mb-4">
                  <li>Money demanded for a job.</li>
                  <li>Fake job offers.</li>
                  <li>Employee misconduct.</li>
                  <li>Recruiter misguidance.</li>
                  <li>Candidate data misuse.</li>
                  <li>Unauthorized third-party activities.</li>
                  <li>Privacy and confidentiality violations.</li>
                </ul>
                <div className="bg-slate-50 rounded-2xl border border-gray-200/80 p-5 space-y-1.5 text-xs sm:text-sm">
                  <p className="font-bold text-gray-900 mb-1">Official Complaint Details</p>
                  <p>
                    <strong>Company:</strong> ATS TECHNOLOGY PVT LTD
                  </p>
                  <p>
                    <strong>Website:</strong>{" "}
                    <a
                      href="https://www.atstechnologyhiring.com"
                      className="text-blue-600 font-semibold underline"
                    >
                      www.atstechnologyhiring.com
                    </a>
                  </p>
                  <p>
                    <strong>Email:</strong>{" "}
                    <a
                      href="mailto:support@atstechnologyhiring.com"
                      className="text-blue-600 font-semibold underline"
                    >
                      support@atstechnologyhiring.com
                    </a>
                  </p>
                  <p>
                    <strong>Registered Office:</strong> 1st Floor, Shree Govind Nagar 1st, Niwaru Road, Jhotwara, Jaipur 302012, Rajasthan, India
                  </p>
                  <p>
                    <strong>Helpdesk Form:</strong>{" "}
                    <Link href="/contact" className="text-blue-600 font-semibold underline">
                      Contact Support
                    </Link>
                  </p>
                </div>
                <p className="text-sm mt-3">
                  All complaints will be reviewed and appropriate action will be taken in accordance with company procedures and applicable laws.
                </p>
              </section>

              <hr className="border-gray-100" />

              {/* 12. Legal Compliance */}
              <section id="legal-compliance" className="scroll-mt-28">
                <div className="flex items-center gap-2.5 mb-3 text-blue-600">
                  <Scale className="w-5 h-5 shrink-0" />
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                    12. Legal Compliance
                  </h2>
                </div>
                <p className="mb-3">
                  ATS TECHNOLOGY PVT LTD is committed to following applicable Indian laws and regulations, including relevant provisions of:
                </p>
                <ul className="space-y-1.5 pl-5 list-disc text-sm mb-3">
                  <li>Digital Personal Data Protection Act, 2023.</li>
                  <li>Digital Personal Data Protection Rules, 2025.</li>
                  <li>Information Technology Act, 2000, and applicable rules.</li>
                  <li>Applicable employment and labour laws.</li>
                  <li>Other relevant laws and regulatory requirements.</li>
                </ul>
                <p className="text-sm">
                  The company reserves the right to initiate appropriate legal proceedings against any person or organization involved in fraud, harassment, unauthorized financial collection, identity misuse, or data theft connected with ATS TECHNOLOGY PVT LTD.
                </p>
              </section>

              <hr className="border-gray-100" />

              {/* 13. Policy Updates */}
              <section id="policy-updates" className="scroll-mt-28">
                <div className="flex items-center gap-2.5 mb-3 text-blue-600">
                  <FileText className="w-5 h-5 shrink-0" />
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                    13. Policy Updates
                  </h2>
                </div>
                <p className="text-sm">
                  ATS TECHNOLOGY PVT LTD may update this policy from time to time to improve candidate protection, privacy standards, and recruitment procedures. Any updated policy will be published on{" "}
                  <a
                    href="https://www.atstechnologyhiring.com"
                    className="text-blue-600 underline font-semibold"
                  >
                    www.atstechnologyhiring.com
                  </a>{" "}
                  with the revised effective date. Users are encouraged to review the policy periodically.
                </p>
              </section>

              <hr className="border-gray-100" />

              {/* 14. Final Declaration */}
              <section id="final-declaration" className="scroll-mt-28">
                <div className="flex items-center gap-2.5 mb-3 text-emerald-600">
                  <ShieldCheck className="w-5 h-5 shrink-0" />
                  <h2 className="text-xl sm:text-2xl font-bold text-gray-900">
                    14. Final Declaration
                  </h2>
                </div>
                <p className="mb-3">
                  ATS TECHNOLOGY PVT LTD makes the following commitments to every candidate registered on ATS TECHNOLOGY PVT LTD:
                </p>
                <ul className="space-y-2 pl-2 text-sm mb-5">
                  {[
                    "We do not charge candidates for recruitment services.",
                    "We do not sell candidate personal information.",
                    "We do not permit unauthorized misuse of candidate documents.",
                    "We do not support fraudulent recruitment practices.",
                    "We do not tolerate employee misconduct or candidate harassment.",
                    "We are committed to protecting candidate privacy and confidentiality.",
                    "We aim to provide genuine job opportunities and recruitment support.",
                    "We will take appropriate action against individuals or organizations involved in misconduct associated with our platform.",
                  ].map((item) => (
                    <li key={item} className="flex items-start gap-2">
                      <CheckCircle2 className="w-4 h-4 text-emerald-600 shrink-0 mt-0.5" />
                      <span>{item}</span>
                    </li>
                  ))}
                </ul>
                <div className="bg-gradient-to-br from-blue-50 to-indigo-50 border border-blue-200 rounded-2xl p-6 text-center space-y-1.5">
                  <p className="text-sm sm:text-base font-black text-blue-950 uppercase tracking-wide">
                    YOUR TRUST IS OUR RESPONSIBILITY.
                  </p>
                  <p className="text-xs sm:text-sm font-bold text-blue-800">
                    ATS TECHNOLOGY PVT LTD – A TRUSTED PLATFORM FOR JOB SEEKERS.
                  </p>
                  <p className="text-xs text-gray-600 pt-1">
                    Powered by <strong>ATS TECHNOLOGY PVT LTD</strong>
                  </p>
                  <p className="text-[11px] text-gray-500">
                    &copy; ATS TECHNOLOGY PVT LTD. All Rights Reserved.
                  </p>
                </div>
              </section>
            </div>
          </div>
        </div>
      </div>
    </HomepageLayout>
  );
}
