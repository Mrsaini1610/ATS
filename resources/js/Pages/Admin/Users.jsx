import React, { useState, useEffect, useMemo, useRef } from "react";
import SidebarLayout from "@/Components/Admin/Layout/Sidebar";
import ViewScrollIndicator from "@/Components/Common/ViewScrollIndicator";
import { Head, usePage, useForm, router } from "@inertiajs/react";
import {
  Search,
  Phone,
  MapPin,
  Briefcase,
  CheckCircle2,
  X,
  UserPlus,
  Globe,
  Smartphone,
  RefreshCw,
  FileSpreadsheet,
  Download,
  MessageCircle,
  LayoutGrid,
  List,
  Calendar,
  GraduationCap,
  Building2,
  Mail,
  UserCheck,
  Tag,
  Upload,
  AlertCircle,
} from "lucide-react";
import * as XLSX from "xlsx";
import { updateAdminField } from "@/Components/Admin/liveValidation";

const INDIA_LOCATIONS = {
  "Rajasthan": {
    "Jaipur": [
      "Malviya Nagar",
      "Vaishali Nagar",
      "Mansarovar",
      "C-Scheme",
      "Raja Park",
      "Tonk Road",
      "Sikar Road",
      "Vidhyadhar Nagar",
      "Jagatpura",
      "Pratap Nagar",
      "Jhotwara",
      "Sodala",
      "Ajmer Road",
      "Gopalpura",
      "Sitapura Industrial Area",
      "VKI Area",
      "Bani Park",
      "Other Area",
    ],
    "Jodhpur": [
      "Sardarpura",
      "Shastri Nagar",
      "Ratanada",
      "Paota",
      "Mandore",
      "Basni",
      "Other Area",
    ],
    "Udaipur": [
      "Sukhadia Circle",
      "Hiran Magri",
      "Panchwati",
      "Fatehpura",
      "Madhuban",
      "Other Area",
    ],
    "Kota": [
      "Talwandi",
      "Vigyan Nagar",
      "Dadabari",
      "Mahaveer Nagar",
      "Indraprastha Area",
      "Other Area",
    ],
    "Ajmer": [
      "Vaishali Nagar",
      "Panchsheel Nagar",
      "Civil Lines",
      "Adarsh Nagar",
      "Other Area",
    ],
    "Bikaner": ["Kote Gate", "Sadul Ganj", "JNV Colony", "Rani Bazar", "Other Area"],
    "Alwar": ["MIA", "Neemrana", "Bhiwadi", "Scheme 2", "Other Area"],
    "Bhilwara": ["Subhash Nagar", "Bhopalganj", "RCS Circle", "Other Area"],
    "Sikar": ["Piprali Road", "Fatehpur Road", "Station Road", "Other Area"],
    "Other City": ["Other Area"],
  },
  "Delhi / NCR": {
    "Delhi": [
      "Connaught Place",
      "South Extension",
      "Dwarka",
      "Rohini",
      "Saket",
      "Karol Bagh",
      "Laxmi Nagar",
      "Janakpuri",
      "Nehru Place",
      "Pitampura",
      "Okhla",
      "Other Area",
    ],
    "Noida": [
      "Sector 18",
      "Sector 62",
      "Sector 15",
      "Sector 128",
      "Sector 137",
      "Greater Noida (Pari Chowk)",
      "Greater Noida West",
      "Other Area",
    ],
    "Gurugram (Gurgaon)": [
      "Cyber City",
      "Sector 29",
      "Golf Course Road",
      "Sohna Road",
      "DLF Phase 1-5",
      "Sector 14",
      "Udyog Vihar",
      "Manesar",
      "Other Area",
    ],
    "Faridabad": ["Sector 15", "Sector 16", "NIT", "Greenfield", "Other Area"],
    "Ghaziabad": ["Indirapuram", "Vaishali", "Raj Nagar Extension", "Kaushambi", "Other Area"],
    "Other City": ["Other Area"],
  },
  "Maharashtra": {
    "Mumbai": [
      "Andheri",
      "Bandra",
      "Borivali",
      "Dadar",
      "Powai",
      "Thane",
      "Navi Mumbai (Vashi)",
      "Malad",
      "Kurla (BKC)",
      "Goregaon",
      "Other Area",
    ],
    "Pune": [
      "Hinjewadi",
      "Shivaji Nagar",
      "Kothrud",
      "Viman Nagar",
      "Baner",
      "Wakad",
      "Hadapsar (Magarpatta)",
      "Kalyani Nagar",
      "Other Area",
    ],
    "Nagpur": ["Dharampeth", "Sadar", "Civil Lines", "Wardha Road", "Other Area"],
    "Nashik": ["College Road", "Gangapur Road", "Indira Nagar", "Other Area"],
    "Other City": ["Other Area"],
  },
  "Karnataka": {
    "Bengaluru": [
      "Koramangala",
      "Indiranagar",
      "Whitefield",
      "HSR Layout",
      "Electronic City",
      "Jayanagar",
      "Marathahalli",
      "BTM Layout",
      "Hebbal",
      "Bellandur",
      "Other Area",
    ],
    "Mysuru": ["Jayalakshmipuram", "Kuvempunagar", "Vijayanagar", "Other Area"],
    "Hubballi": ["Vidyanagar", "Keshwapur", "Gokul Road", "Other Area"],
    "Other City": ["Other Area"],
  },
  "Telangana": {
    "Hyderabad": [
      "HITEC City",
      "Gachibowli",
      "Madhapur",
      "Banjara Hills",
      "Jubilee Hills",
      "Begumpet",
      "Secunderabad",
      "Kukatpally",
      "Kondapur",
      "Manikonda",
      "Other Area",
    ],
    "Warangal": ["Hanamkonda", "Kazipet", "Subedari", "Other Area"],
    "Other City": ["Other Area"],
  },
  "Uttar Pradesh": {
    "Lucknow": [
      "Gomti Nagar",
      "Hazratganj",
      "Alambagh",
      "Indira Nagar",
      "Mahanagar",
      "Aliganj",
      "Vibhuti Khand",
      "Other Area",
    ],
    "Kanpur": ["Civil Lines", "Swaroop Nagar", "Kakadeo", "Kidwai Nagar", "Other Area"],
    "Agra": ["Sanjay Place", "Tajganj", "Kamla Nagar", "Other Area"],
    "Varanasi": ["Sigra", "Bhelupur", "Lanka", "Shivpur", "Other Area"],
    "Prayagraj": ["Civil Lines", "Katra", "George Town", "Other Area"],
    "Meerut": ["Shastri Nagar", "Modipuram", "Begum Bridge", "Other Area"],
    "Other City": ["Other Area"],
  },
  "Gujarat": {
    "Ahmedabad": [
      "SG Highway",
      "Satellite",
      "Navrangpura",
      "Bodakdev",
      "Prahlad Nagar",
      "Vastrapur",
      "Maninagar",
      "Other Area",
    ],
    "Surat": ["Athwa Lines", "Adajan", "Vesu", "Varachha", "Piplod", "Other Area"],
    "Vadodara": ["Alkapuri", "Sayajigunj", "Manjalpur", "Gotri", "Other Area"],
    "Rajkot": ["Kalawad Road", "Yagnik Road", "University Road", "Other Area"],
    "Other City": ["Other Area"],
  },
  "Madhya Pradesh": {
    "Indore": [
      "Vijay Nagar",
      "Palasia",
      "Bhawarkua",
      "Rajwada",
      "Super Corridor",
      "AB Road",
      "Other Area",
    ],
    "Bhopal": [
      "MP Nagar",
      "Arera Colony",
      "Kolar Road",
      "New Market",
      "Hoshangabad Road",
      "Other Area",
    ],
    "Gwalior": ["City Centre", "Lashkar", "Morar", "Other Area"],
    "Jabalpur": ["Civil Lines", "Wright Town", "Napier Town", "Other Area"],
    "Other City": ["Other Area"],
  },
  "Tamil Nadu": {
    "Chennai": [
      "T. Nagar",
      "Adyar",
      "Velachery",
      "Anna Nagar",
      "OMR",
      "Guindy",
      "Nungambakkam",
      "Other Area",
    ],
    "Coimbatore": ["Gandhipuram", "RS Puram", "Peelamedu", "Saibaba Colony", "Other Area"],
    "Madurai": ["KK Nagar", "Anna Nagar", "Simmakkal", "Other Area"],
    "Other City": ["Other Area"],
  },
  "West Bengal": {
    "Kolkata": [
      "Salt Lake",
      "Park Street",
      "New Town",
      "Howrah",
      "Ballygunge",
      "Rajarhat",
      "Sector V",
      "Other Area",
    ],
    "Siliguri": ["Sevoke Road", "Matigara", "Pradhan Nagar", "Other Area"],
    "Other City": ["Other Area"],
  },
  "Punjab & Haryana": {
    "Chandigarh": [
      "Sector 17",
      "Sector 35",
      "Sector 22",
      "Sector 8",
      "Mohali Phase 7",
      "Mohali Phase 8B (IT Park)",
      "Panchkula Sector 5",
      "Other Area",
    ],
    "Ludhiana": ["Civil Lines", "Model Town", "Ferozepur Road", "Other Area"],
    "Amritsar": ["Mall Road", "Ranjit Avenue", "Lawrence Road", "Other Area"],
    "Jalandhar": ["Model Town", "Civil Lines", "Other Area"],
    "Other City": ["Other Area"],
  },
  "Bihar": {
    "Patna": [
      "Bailey Road",
      "Kankarbagh",
      "Boring Road",
      "Fraser Road",
      "Danapur",
      "Rajendra Nagar",
      "Other Area",
    ],
    "Gaya": ["Civil Lines", "AP Colony", "Other Area"],
    "Muzaffarpur": ["Mithanpura", "Brahmpura", "Other Area"],
    "Other City": ["Other Area"],
  },
  "Other State": {
    "Other City": ["Other Area"],
  },
};

const QUALIFICATIONS = [
  "10th Pass (Matriculation)",
  "12th Pass (Higher Secondary)",
  "Diploma / ITI",
  "Graduate - B.A.",
  "Graduate - B.Com.",
  "Graduate - B.Sc.",
  "Graduate - B.Tech / B.E.",
  "Graduate - BCA / BBA",
  "Post Graduate - M.A. / M.Com. / M.Sc.",
  "Post Graduate - MBA / PGDM",
  "Post Graduate - M.Tech / MCA",
  "Doctorate / Ph.D",
  "Other Qualification",
];

export default function Users({ users = [], categories = [], referralAdmins = [], canViewAll = false, scope = "your" }) {
  const { auth, flash } = usePage().props;
  const admin = auth?.admin;
  const permissions = admin?.permissions || [];
  const can = (permission) => admin?.role === "super_admin" || permissions.includes(permission);
  const canManageReferrals = can("manage_referrals");

  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");
  const initialPlatform = typeof window !== "undefined" ? (new URLSearchParams(window.location.search).get("platform") || "all") : "all";
  const [platformFilter, setPlatformFilter] = useState(["all", "web", "app", "both"].includes(initialPlatform) ? initialPlatform : "all"); // 'all' | 'web' | 'app' | 'both'
  const [selectedUser, setSelectedUser] = useState(null);
  const userDetailContentRef = useRef(null);

  // Auto-scroll split view & center selected candidate card so list card and inspection panel align side-by-side
  useEffect(() => {
    if (selectedUser && typeof window !== "undefined") {
      if (userDetailContentRef.current) {
        userDetailContentRef.current.scrollTop = 0;
      }
      requestAnimationFrame(() => {
        const panel = document.getElementById("admin-user-detail-panel");
        const split = document.getElementById("admin-users-split-view");
        if (window.innerWidth < 1024 && panel) {
          panel.scrollIntoView({ behavior: "smooth", block: "start" });
        } else if (split) {
          split.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
      });
      const timer = setTimeout(() => {
        const cardEl = document.getElementById(`admin-user-card-${selectedUser.uuid}`);
        if (cardEl) {
          cardEl.scrollIntoView({ behavior: "smooth", block: "center", inline: "nearest" });
        }
      }, 90);
      return () => clearTimeout(timer);
    }
  }, [selectedUser?.uuid]);

  // Real-time live candidates auto-refresh every 15s without losing scroll/state
  useEffect(() => {
    const timer = setInterval(() => {
      if (document.activeElement && ['INPUT', 'TEXTAREA', 'SELECT'].includes(document.activeElement.tagName)) return;
      router.reload({
        only: ["users"],
        preserveScroll: true,
        preserveState: true,
      });
    }, 15000);

    return () => clearInterval(timer);
  }, []);

  // Keep selectedUser updated when users reload
  useEffect(() => {
    if (selectedUser) {
      const refreshed = users.find((u) => (u.uuid && u.uuid === selectedUser.uuid) || (u.id && u.id === selectedUser.id));
      if (refreshed) {
        setSelectedUser(refreshed);
      }
    }
  }, [users]);
  const [addModal, setAddModal] = useState(false);
  const [bulkModal, setBulkModal] = useState(false);
  const [bulkFileName, setBulkFileName] = useState("");
  const [bulkRows, setBulkRows] = useState([]);
  const [bulkParseError, setBulkParseError] = useState("");
  const [bulkUploading, setBulkUploading] = useState(false);
  const [skipInvalidRows, setSkipInvalidRows] = useState(true);
  const [bulkServerResult, setBulkServerResult] = useState(null);
  const bulkFileInputRef = useRef(null);
  const [viewFormat, setViewFormat] = useState("table"); // 'table' | 'cards'
  const [referralTargetAdminId, setReferralTargetAdminId] = useState("");
  const [referralCodeInput, setReferralCodeInput] = useState("");
  const [savingReferral, setSavingReferral] = useState(false);
  const [referralError, setReferralError] = useState("");
  const [referralModalUser, setReferralModalUser] = useState(null);

  useEffect(() => {
    if (selectedUser) {
      setReferralTargetAdminId(selectedUser.referredByAdminId ? String(selectedUser.referredByAdminId) : "");
      setReferralCodeInput(selectedUser.referralCodeUsed || "");
      setReferralError("");
    }
  }, [selectedUser?.uuid, selectedUser?.referredByAdminId, selectedUser?.referralCodeUsed]);

  const { data, setData, post, processing, reset, errors, clearErrors, setError, transform } = useForm({
    name: "",
    phone: "",
    dob: "",
    qualification: "Graduate - B.Tech / B.E.",
    customQualification: "",
    state: "Rajasthan",
    customState: "",
    city: "Jaipur",
    customCity: "",
    area: "Malviya Nagar",
    customArea: "",
    email: "",
    jobTitle: "",
    experience: "Fresher",
    category: "",
    referred_by_admin_id: "",
    referral_code: "",
  });

  // Maximum DOB (candidates must be at least 14 years old)
  const maxDobString = useMemo(() => {
    const d = new Date();
    d.setFullYear(d.getFullYear() - 14);
    return d.toISOString().split("T")[0];
  }, []);

  const availableStates = useMemo(() => Object.keys(INDIA_LOCATIONS), []);

  const availableCities = useMemo(() => {
    const stateCities = INDIA_LOCATIONS[data.state];
    if (stateCities && typeof stateCities === "object") {
      return Object.keys(stateCities);
    }
    return ["Other City"];
  }, [data.state]);

  const availableAreas = useMemo(() => {
    const stateCities = INDIA_LOCATIONS[data.state];
    if (stateCities && stateCities[data.city]) {
      return stateCities[data.city];
    }
    return ["Other Area"];
  }, [data.state, data.city]);

  const handleStateChange = (newState) => {
    const stateCities = INDIA_LOCATIONS[newState];
    const cityList = stateCities ? Object.keys(stateCities) : ["Other City"];
    const defaultCity = cityList[0] || "Other City";
    const areaList = (stateCities && stateCities[defaultCity]) || ["Other Area"];
    const defaultArea = areaList[0] || "Other Area";

    setData((prev) => ({
      ...prev,
      state: newState,
      customState: "",
      city: defaultCity,
      customCity: "",
      area: defaultArea,
      customArea: "",
    }));
    clearErrors(["state", "city", "area"]);
  };

  const handleCityChange = (newCity) => {
    const stateCities = INDIA_LOCATIONS[data.state];
    const areaList = (stateCities && stateCities[newCity]) || ["Other Area"];
    const defaultArea = areaList[0] || "Other Area";

    setData((prev) => ({
      ...prev,
      city: newCity,
      customCity: newCity === "Other City" ? prev.customCity : "",
      area: defaultArea,
      customArea: "",
    }));
    clearErrors(["city", "area"]);
  };

  const openAddModal = () => {
    clearErrors();
    reset();
    setData({
      name: "",
      phone: "",
      dob: "",
      qualification: "Graduate - B.Tech / B.E.",
      customQualification: "",
      state: "Rajasthan",
      customState: "",
      city: "Jaipur",
      customCity: "",
      area: "Malviya Nagar",
      customArea: "",
      email: "",
      jobTitle: "",
      experience: "Fresher",
      category: "",
      referred_by_admin_id: "",
      referral_code: "",
    });
    setAddModal(true);
  };

  const closeAddModal = () => {
    setAddModal(false);
    reset();
    clearErrors();
  };

  const handleCreateUser = (e) => {
    e.preventDefault();
    clearErrors();

    let hasError = false;
    if (!data.name?.trim()) {
      setError("name", "Candidate full name is required.");
      hasError = true;
    }
    const cleanDigits = (data.phone || "").replace(/\D+/g, "");
    if (!cleanDigits || cleanDigits.length < 10) {
      setError("phone", "Please enter a valid 10-digit mobile number.");
      hasError = true;
    }
    if (!data.dob) {
      setError("dob", "Date of birth is required.");
      hasError = true;
    }
    const finalQualification = data.qualification === "Other Qualification" ? data.customQualification?.trim() : data.qualification?.trim();
    if (!finalQualification) {
      setError("qualification", "Qualification is required.");
      hasError = true;
    }
    const finalState = data.state === "Other State" && data.customState?.trim() ? data.customState.trim() : data.state?.trim();
    if (!finalState) {
      setError("state", "State is required.");
      hasError = true;
    }
    const finalCity = data.city === "Other City" ? data.customCity?.trim() : data.city?.trim();
    if (!finalCity) {
      setError("city", "City is required.");
      hasError = true;
    }
    const finalArea = data.area === "Other Area" ? data.customArea?.trim() : data.area?.trim();
    if (!finalArea) {
      setError("area", "Area is required.");
      hasError = true;
    }

    if (hasError) return;

    transform((formData) => ({
      ...formData,
      qualification: finalQualification,
      state: finalState,
      city: finalCity,
      area: finalArea,
      email: formData.email?.trim() || null,
      jobTitle: formData.jobTitle?.trim() || null,
      category: formData.category || null,
      experience: formData.experience || null,
      referred_by_admin_id: formData.referred_by_admin_id || null,
      referral_code: formData.referral_code?.trim().toUpperCase() || null,
    }));

    post(route("admin.users.store"), {
      preserveScroll: true,
      onSuccess: () => closeAddModal(),
    });
  };

  const handleToggleStatus = (uuid) => {
    router.post(route("admin.users.toggle-status", uuid), {}, {
      preserveScroll: true,
      onSuccess: () => {
        if (selectedUser?.uuid === uuid) {
          setSelectedUser((prev) =>
            prev ? { ...prev, status: prev.status === "active" ? "inactive" : "active" } : null
          );
        }
      },
    });
  };

  const openReferralModal = (user) => {
    setReferralModalUser(user);
    setReferralTargetAdminId(user?.referredByAdminId ? String(user.referredByAdminId) : "");
    setReferralCodeInput(user?.referralCodeUsed || "");
    setReferralError("");
  };

  const handleAssignReferral = (clear = false, targetUser = null) => {
    const candidate = targetUser || referralModalUser || selectedUser;
    if (!candidate || savingReferral) return;
    setReferralError("");
    if (!clear && !referralTargetAdminId && !referralCodeInput.trim()) {
      setReferralError("Select an Admin / Team Member or enter a valid Referral Code.");
      return;
    }
    setSavingReferral(true);
    router.post(
      route("admin.users.update-referral", candidate.uuid),
      clear
        ? { clear: true }
        : {
          referred_by_admin_id: referralTargetAdminId || null,
          referral_code: referralCodeInput.trim().toUpperCase() || null,
        },
      {
        preserveScroll: true,
        onSuccess: () => {
          setReferralModalUser(null);
        },
        onFinish: () => setSavingReferral(false),
        onError: (errs) => {
          setReferralError(errs?.referral_code || errs?.referred_by_admin_id || "Unable to update referral code.");
        },
      }
    );
  };

  // Export filtered candidates to Excel (.xlsx)
  const handleExportExcel = () => {
    if (!filtered || filtered.length === 0) {
      alert("No candidates found for the selected filter.");
      return;
    }

    const exportRows = filtered.map((u, idx) => ({
      "S.No": idx + 1,
      "Candidate Name": u.name || "—",
      "Phone": u.phone || "—",
      "Email": u.email || "—",
      "Date of Birth": u.dob || "—",
      "Qualification": u.qualification || "—",
      "State": u.state || "—",
      "City": u.city || "—",
      "Area": u.area || "—",
      "Target Job Title": u.jobTitle || "—",
      "Experience": u.experience || "—",
      "Platform": u.platform === "both" ? "Both (Web & App)" : (u.platform === "app" ? "App" : "Web"),
      "Registered Via": (u.registeredFrom || "web").toUpperCase(),
      "Status": (u.status || "active").toUpperCase(),
      "Joined Date": u.registeredAt || "—",
      "Applied Jobs": u.appliedCount ?? 0,
      "Referral Code Used": u.referralCodeUsed || "—",
      "Referred By": u.referredByAdminName || "—",
      "Referral Filled By": u.referralFilledByName || (u.referredByAdminName ? "Candidate / Self" : "—"),
      "Web Last Active": u.webLastActive || "—",
      "App Last Active": u.appLastActive || "—",
    }));

    const ws = XLSX.utils.json_to_sheet(exportRows);
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Candidates");

    const filterSuffix = platformFilter !== "all" ? `_${platformFilter}` : "_all";
    const fileName = `ATS_Candidates${filterSuffix}_${new Date().toISOString().slice(0, 10)}.xlsx`;
    XLSX.writeFile(wb, fileName);
  };

  // --- Bulk Upload Template & Excel/CSV Parser ---
  const openBulkModal = () => {
    setBulkFileName("");
    setBulkRows([]);
    setBulkParseError("");
    setBulkServerResult(null);
    setSkipInvalidRows(true);
    setBulkModal(true);
  };

  const closeBulkModal = () => {
    setBulkModal(false);
    setBulkParseError("");
    if (bulkFileInputRef.current) bulkFileInputRef.current.value = "";
  };

  const downloadBulkExcelTemplate = () => {
    const sampleCategory = categories?.[0]?.name || "IT / Software";
    const headers = [
      "Name *",
      "Phone *",
      "DOB (YYYY-MM-DD) *",
      "Qualification *",
      "State *",
      "City *",
      "Area *",
      "Email",
      "Job Title",
      "Experience (Years)",
      "Category",
      "Skills (Comma Separated)",
      ...(canManageReferrals ? ["Referral Code"] : []),
    ];

    const sampleRow1 = [
      "Rahul Sharma",
      "9876543210",
      "1998-05-14",
      "Graduate - B.Tech / B.E.",
      "Rajasthan",
      "Jaipur",
      "Malviya Nagar",
      "rahul.sharma@example.com",
      "Software Developer",
      "2",
      sampleCategory,
      "React, Laravel, SQL",
      ...(canManageReferrals ? [admin?.referral_code || ""] : []),
    ];

    const sampleRow2 = [
      "Priya Verma",
      "9829012345",
      "2001-11-22",
      "12th Pass",
      "Rajasthan",
      "Jaipur",
      "Vaishali Nagar",
      "",
      "Customer Support Executive",
      "Fresher",
      sampleCategory,
      "Communication, MS Office",
      ...(canManageReferrals ? [""] : []),
    ];

    const ws = XLSX.utils.aoa_to_sheet([headers, sampleRow1, sampleRow2]);
    ws["!cols"] = [
      { wch: 22 }, { wch: 15 }, { wch: 20 }, { wch: 26 },
      { wch: 15 }, { wch: 15 }, { wch: 18 }, { wch: 26 },
      { wch: 24 }, { wch: 18 }, { wch: 20 }, { wch: 26 },
      ...(canManageReferrals ? [{ wch: 18 }] : []),
    ];

    const refSheetRows = [
      ["ATS Bulk Candidate Upload — Instructions & Reference"],
      ["1. Fields marked with * are mandatory: Name, 10-digit Phone, DOB (YYYY-MM-DD), Qualification, State, City, Area."],
      ["2. Maximum 1000 candidates per upload batch. Duplicate phones or emails are safely skipped."],
      ["3. Default password for bulk-created candidates is Password@123 (candidates can log in via Mobile OTP)."],
      [],
      ["Available Job Categories"],
      ...(Array.isArray(categories) && categories.length > 0 ? categories.map((c) => [c.name]) : [["IT / Software"]]),
    ];

    if (canManageReferrals && Array.isArray(referralAdmins) && referralAdmins.length > 0) {
      refSheetRows.push([], ["Active Referral Codes (Admin / Team Members)", "Role", "Referral Code"]);
      referralAdmins.forEach((a) => {
        refSheetRows.push([a.name, (a.role || "").replace("_", " "), a.referral_code || ""]);
      });
    }

    const wsRef = XLSX.utils.aoa_to_sheet(refSheetRows);
    wsRef["!cols"] = [{ wch: 48 }, { wch: 18 }, { wch: 22 }];

    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Candidates");
    XLSX.utils.book_append_sheet(wb, wsRef, "Reference Guide");
    XLSX.writeFile(wb, "ATS_Candidates_Bulk_Template.xlsx");
  };

  const normalizeBulkDateCell = (val) => {
    if (val === null || val === undefined || val === "") return "";
    if (val instanceof Date && !Number.isNaN(val.getTime())) {
      const y = val.getFullYear();
      const m = String(val.getMonth() + 1).padStart(2, "0");
      const d = String(val.getDate()).padStart(2, "0");
      return `${y}-${m}-${d}`;
    }
    if (typeof val === "number" && val > 1000 && val < 80000) {
      const utc = new Date(Math.round((val - 25569) * 86400 * 1000));
      if (!Number.isNaN(utc.getTime())) {
        return utc.toISOString().slice(0, 10);
      }
    }
    const str = String(val).trim();
    const dmy = str.match(/^(\d{1,2})[-/](\d{1,2})[-/](\d{4})$/);
    if (dmy) {
      return `${dmy[3]}-${dmy[2].padStart(2, "0")}-${dmy[1].padStart(2, "0")}`;
    }
    return str;
  };

  const normalizeBulkPhoneCell = (val) => {
    let digits = String(val ?? "").replace(/\D+/g, "");
    if (digits.length === 12 && digits.startsWith("91")) digits = digits.slice(2);
    if (digits.length === 11 && digits.startsWith("0")) digits = digits.slice(1);
    return digits;
  };

  const mapBulkHeaderKey = (rawHeader) => {
    const h = String(rawHeader || "").toLowerCase().replace(/\*/g, "").trim();
    if (!h) return "";
    if (h.includes("name") && !h.includes("user")) return "name";
    if (h.includes("phone") || h.includes("mobile")) return "phone";
    if (h.includes("dob") || h.includes("birth")) return "dob";
    if (h.includes("qualif") || h.includes("educat")) return "qualification";
    if (h === "state") return "state";
    if (h === "city") return "city";
    if (h === "area" || h.includes("local")) return "area";
    if (h.includes("email")) return "email";
    if (h.includes("title") || h.includes("role")) return "jobTitle";
    if (h.includes("exp")) return "experience";
    if (h.includes("cat")) return "category";
    if (h.includes("skill")) return "skills";
    if (h.includes("ref")) return "referral_code";
    return h;
  };

  const handleBulkFileChange = async (e) => {
    const file = e.target.files?.[0];
    setBulkParseError("");
    setBulkServerResult(null);
    if (!file) return;

    setBulkFileName(file.name);
    try {
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: "array", cellDates: true });
      const firstSheetName = workbook.SheetNames[0];
      if (!firstSheetName) {
        setBulkParseError("Uploaded file contains no worksheets.");
        setBulkRows([]);
        return;
      }

      const matrix = XLSX.utils.sheet_to_json(workbook.Sheets[firstSheetName], { header: 1, defval: "" });
      if (!matrix || matrix.length < 2) {
        setBulkParseError("File has no candidate data rows below the header row.");
        setBulkRows([]);
        return;
      }

      const keys = matrix[0].map(mapBulkHeaderKey);
      if (!keys.includes("name") || !keys.includes("phone")) {
        setBulkParseError("Invalid template headers. Please download and use the sample template.");
        setBulkRows([]);
        return;
      }

      const existingPhones = new Set(users.map((u) => normalizeBulkPhoneCell(u.phone)).filter(Boolean));
      const existingEmails = new Set(
        users.map((u) => (u.email && u.email !== "—" ? u.email.toLowerCase().trim() : "")).filter(Boolean)
      );
      const validRefCodes = new Set(
        referralAdmins.map((a) => String(a.referral_code || "").toUpperCase().trim()).filter(Boolean)
      );
      const seenPhones = new Set();
      const seenEmails = new Set();

      const parsed = [];
      for (let i = 1; i < matrix.length; i++) {
        const rawRow = matrix[i];
        if (!Array.isArray(rawRow) || rawRow.every((cell) => String(cell ?? "").trim() === "")) {
          continue;
        }

        const obj = { _row: i + 1 };
        keys.forEach((k, colIdx) => {
          if (k) obj[k] = rawRow[colIdx] ?? "";
        });

        const name = String(obj.name || "").trim();
        const phone = normalizeBulkPhoneCell(obj.phone);
        const dob = normalizeBulkDateCell(obj.dob);
        const qualification = String(obj.qualification || "").trim();
        const state = String(obj.state || "").trim();
        const city = String(obj.city || "").trim();
        const area = String(obj.area || "").trim();
        const email = String(obj.email || "").trim();
        const emailLower = email.toLowerCase();
        const jobTitle = String(obj.jobTitle || "").trim();
        const experience = String(obj.experience || "").trim();
        const category = String(obj.category || "").trim();
        const skills = String(obj.skills || "").trim();
        const referral_code = String(obj.referral_code || "").toUpperCase().trim();

        const issues = [];
        if (!name) issues.push("Missing Name");
        if (!/^\d{10}$/.test(phone)) issues.push("Invalid 10-digit Phone");
        else if (existingPhones.has(phone)) issues.push("Phone already exists");
        else if (seenPhones.has(phone)) issues.push("Duplicate Phone in file");

        if (!/^\d{4}-\d{2}-\d{2}$/.test(dob) || dob > maxDobString) {
          issues.push("Invalid DOB / Age < 14");
        }
        if (!qualification) issues.push("Missing Qualification");
        if (!state) issues.push("Missing State");
        if (!city) issues.push("Missing City");
        if (!area) issues.push("Missing Area");

        if (email) {
          if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) issues.push("Invalid Email");
          else if (existingEmails.has(emailLower)) issues.push("Email already exists");
          else if (seenEmails.has(emailLower)) issues.push("Duplicate Email in file");
        }

        if (canManageReferrals && referral_code && !validRefCodes.has(referral_code)) {
          issues.push(`Unknown Referral '${referral_code}'`);
        }

        if (/^\d{10}$/.test(phone)) seenPhones.add(phone);
        if (emailLower) seenEmails.add(emailLower);

        parsed.push({
          _row: i + 1,
          name,
          phone,
          dob,
          qualification,
          state,
          city,
          area,
          email,
          jobTitle,
          experience,
          category,
          skills,
          referral_code: canManageReferrals ? referral_code : "",
          _valid: issues.length === 0,
          _issues: issues,
        });
      }

      if (parsed.length === 0) {
        setBulkParseError("No non-empty candidate rows found in the sheet.");
        setBulkRows([]);
        return;
      }

      if (parsed.length > 1000) {
        setBulkParseError(`File contains ${parsed.length} rows. Please upload at most 1000 candidates per batch.`);
      }

      setBulkRows(parsed);
    } catch (err) {
      setBulkParseError("Unable to read file. Please upload a valid .xlsx, .xls, or .csv file.");
      setBulkRows([]);
    }
  };

  const bulkValidRows = useMemo(() => bulkRows.filter((r) => r._valid), [bulkRows]);
  const bulkInvalidRows = useMemo(() => bulkRows.filter((r) => !r._valid), [bulkRows]);

  const handleBulkUploadSubmit = () => {
    // Send all parsed rows so server skips invalid/duplicate rows during processing and reports ALL row errors back after completion
    const rowsToSend = (skipInvalidRows ? bulkRows : bulkValidRows).slice(0, 1000);
    if (rowsToSend.length === 0 || bulkUploading) return;

    setBulkUploading(true);
    setBulkParseError("");
    router.post(
      route("admin.users.bulk-upload"),
      { rows: rowsToSend },
      {
        preserveScroll: true,
        onSuccess: (page) => {
          const result = page?.props?.flash?.bulk_upload_result || null;
          setBulkServerResult(result);
          if (result && result.imported > 0) {
            setBulkRows([]);
            setBulkFileName("");
            if (bulkFileInputRef.current) bulkFileInputRef.current.value = "";
          }
        },
        onError: (errs) => {
          setBulkParseError(errs?.rows || errs?.file || "Bulk upload failed. Please check the rows and try again.");
        },
        onFinish: () => setBulkUploading(false),
      }
    );
  };

  const downloadBulkErrorReport = (errorsList) => {
    if (!Array.isArray(errorsList) || errorsList.length === 0) return;
    const rows = errorsList.map((e) => ({
      "Excel Row #": e.row ?? "—",
      "Name": e.name ?? "—",
      "Phone": e.phone ?? "—",
      "Reason Skipped": e.reason ?? "—",
    }));
    const ws = XLSX.utils.json_to_sheet(rows);
    ws["!cols"] = [{ wch: 14 }, { wch: 24 }, { wch: 16 }, { wch: 48 }];
    const wb = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(wb, ws, "Skipped Rows");
    XLSX.writeFile(wb, `ATS_Bulk_Skipped_Rows_${new Date().toISOString().slice(0, 10)}.xlsx`);
  };

  const filtered = users.filter((u) => {
    const q = search.toLowerCase();
    const matchesSearch =
      !search ||
      (u.name || "").toLowerCase().includes(q) ||
      (u.phone || "").includes(q) ||
      (u.city || "").toLowerCase().includes(q) ||
      (u.jobTitle || "").toLowerCase().includes(q);

    const matchesStatus = statusFilter === "all" || u.status === statusFilter;
    const matchesPlatform = platformFilter === "all" || u.platform === platformFilter;
    return matchesSearch && matchesStatus && matchesPlatform;
  });

  // Platform statistics
  const platformCounts = {
    all: users.length,
    web: users.filter((u) => u.platform === "web").length,
    app: users.filter((u) => u.platform === "app").length,
    both: users.filter((u) => u.platform === "both").length,
  };

  return (
    <>
      <Head title="Registered Candidates - ATS TECHNOLOGY PVT LTD Admin" />

      <div className="p-3.5 sm:p-5 lg:p-6 pb-25">
        {flash?.success && (
          <div className="mb-5 flex items-center gap-2 bg-gray-900 text-white px-4 py-2.5 rounded-xl shadow-xl text-sm font-medium">
            <CheckCircle2 className="w-4 h-4 text-green-400 shrink-0" /> {flash.success}
          </div>
        )}

        {flash?.error && (
          <div className="mb-5 flex items-center gap-2 bg-red-600 text-white px-4 py-2.5 rounded-xl shadow-xl text-sm font-medium">
            <AlertCircle className="w-4 h-4 text-white shrink-0" /> {flash.error}
          </div>
        )}

        {/* Bulk Upload Candidates Modal */}
        {bulkModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-3 sm:px-4 backdrop-blur-xs">
            <div className="bg-white rounded-2xl p-5 sm:p-6 w-full max-w-3xl shadow-2xl border border-gray-100 max-h-[92vh] overflow-y-auto [scrollbar-width:thin]">
              <div className="flex items-center justify-between mb-4 border-b border-gray-100 pb-3">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-indigo-50 text-indigo-600 flex items-center justify-center">
                    <Upload className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 text-base">Bulk Upload Candidates</h3>
                    <p className="text-xs text-gray-500">Download template, fill candidate details, and upload (.xlsx, .xls, or .csv)</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeBulkModal}
                  className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg cursor-pointer transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              {/* Step 1: Download Sample Template */}
              <div className="p-4 bg-indigo-50/70 border border-indigo-200 rounded-xl mb-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <p className="text-xs font-bold text-indigo-900">Step 1: Download Sample Template</p>
                  <p className="text-[11px] text-indigo-700 mt-0.5 leading-snug">
                    Required: Name, 10-digit Phone, DOB (YYYY-MM-DD), Qualification, State, City, Area. Optional: Email, Job Title, Experience, Category, Skills{canManageReferrals ? ", Referral Code" : ""}.
                  </p>
                </div>
                <div className="flex items-center gap-2 shrink-0 flex-wrap">
                  <button
                    type="button"
                    onClick={downloadBulkExcelTemplate}
                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs font-bold shadow-xs cursor-pointer transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    Excel Template (.xlsx)
                  </button>
                  <a
                    href={route("admin.users.bulk-template")}
                    className="inline-flex items-center gap-1.5 px-3 py-2 bg-white hover:bg-indigo-100 text-indigo-700 border border-indigo-200 rounded-xl text-xs font-bold cursor-pointer transition"
                  >
                    <Download className="w-3.5 h-3.5" />
                    CSV (.csv)
                  </a>
                </div>
              </div>

              {/* Step 2: File Picker */}
              <div className="mb-4">
                <label className="block text-xs font-bold text-gray-700 mb-1.5">
                  Step 2: Select Filled Excel / CSV File
                </label>
                <div
                  onClick={() => bulkFileInputRef.current?.click()}
                  className="border-2 border-dashed border-gray-300 hover:border-indigo-400 bg-gray-50/70 hover:bg-indigo-50/30 rounded-xl p-5 text-center cursor-pointer transition"
                >
                  <input
                    ref={bulkFileInputRef}
                    type="file"
                    accept=".xlsx,.xls,.csv"
                    onChange={handleBulkFileChange}
                    className="hidden"
                  />
                  <FileSpreadsheet className="w-8 h-8 text-indigo-500 mx-auto mb-1.5" />
                  <p className="text-xs font-bold text-gray-800">
                    {bulkFileName ? `Selected: ${bulkFileName}` : "Click to choose .xlsx, .xls, or .csv file"}
                  </p>
                  <p className="text-[11px] text-gray-400 mt-0.5">Maximum 1000 candidates per upload</p>
                </div>
              </div>

              {bulkParseError && (
                <div className="mb-4 p-3 rounded-xl bg-red-50 border border-red-200 text-xs text-red-700 font-semibold flex items-center gap-2">
                  <AlertCircle className="w-4 h-4 shrink-0" />
                  <span>{bulkParseError}</span>
                </div>
              )}

              {/* Server Upload Result Banner */}
              {bulkServerResult && (
                <div className={`mb-4 p-3.5 rounded-xl border ${bulkServerResult.imported > 0 ? "bg-emerald-50 border-emerald-200" : "bg-amber-50 border-amber-200"}`}>
                  <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
                    <div className="text-xs font-bold text-gray-900">
                      Upload Summary: <span className="text-emerald-700">{bulkServerResult.imported} Imported</span> · <span className="text-red-600">{bulkServerResult.skipped} Skipped</span> (out of {bulkServerResult.total})
                    </div>
                    {bulkServerResult.errors?.length > 0 && (
                      <button
                        type="button"
                        onClick={() => downloadBulkErrorReport(bulkServerResult.errors)}
                        className="inline-flex items-center gap-1 px-2.5 py-1 bg-white border border-gray-200 hover:bg-gray-100 rounded-lg text-[11px] font-bold text-gray-700 cursor-pointer"
                      >
                        <Download className="w-3 h-3" /> Download Skipped Report
                      </button>
                    )}
                  </div>
                  {bulkServerResult.errors?.length > 0 && (
                    <div className="mt-2 max-h-48 overflow-y-auto text-[11px] text-gray-700 space-y-1 border-t border-gray-200/70 pt-2">
                      {bulkServerResult.errors.map((err, i) => (
                        <p key={i}>Row {err.row} ({err.name} / {err.phone}): <span className="text-red-600 font-medium">{err.reason}</span></p>
                      ))}
                    </div>
                  )}
                </div>
              )}

              {/* Live Preview Table */}
              {bulkRows.length > 0 && (
                <div className="mb-4 border border-gray-200 rounded-xl overflow-hidden">
                  <div className="px-3.5 py-2.5 bg-gray-50 border-b border-gray-200 flex flex-wrap items-center justify-between gap-2 text-xs">
                    <div className="flex items-center gap-2 font-bold">
                      <span className="text-gray-700">Parsed: {bulkRows.length}</span>
                      <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800">{bulkValidRows.length} Ready</span>
                      {bulkInvalidRows.length > 0 && (
                        <span className="px-2 py-0.5 rounded-full bg-red-100 text-red-700">{bulkInvalidRows.length} Duplicate / Issues</span>
                      )}
                    </div>
                    {bulkInvalidRows.length > 0 && (
                      <label className="flex items-center gap-1.5 text-[11px] font-semibold text-gray-600 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={skipInvalidRows}
                          onChange={(e) => setSkipInvalidRows(e.target.checked)}
                          className="rounded border-gray-300 text-indigo-600"
                        />
                        Auto-skip invalid/duplicate rows
                      </label>
                    )}
                  </div>

                  <div className="max-h-56 overflow-auto [scrollbar-width:thin]">
                    <table className="w-full text-left border-collapse text-[11px]">
                      <thead className="bg-slate-100 text-gray-600 uppercase sticky top-0">
                        <tr>
                          <th className="py-2 px-2.5">#</th>
                          <th className="py-2 px-2.5">Name</th>
                          <th className="py-2 px-2.5">Phone</th>
                          <th className="py-2 px-2.5">DOB</th>
                          <th className="py-2 px-2.5">City / Area</th>
                          {canManageReferrals && <th className="py-2 px-2.5">Referral</th>}
                          <th className="py-2 px-2.5">Status</th>
                        </tr>
                      </thead>
                      <tbody className="divide-y divide-gray-100">
                        {bulkRows.slice(0, 100).map((r) => (
                          <tr key={r._row} className={r._valid ? "bg-white" : "bg-red-50/50"}>
                            <td className="py-1.5 px-2.5 text-gray-400">{r._row}</td>
                            <td className="py-1.5 px-2.5 font-semibold text-gray-900">{r.name || "—"}</td>
                            <td className="py-1.5 px-2.5 font-mono text-gray-700">{r.phone || "—"}</td>
                            <td className="py-1.5 px-2.5 text-gray-600">{r.dob || "—"}</td>
                            <td className="py-1.5 px-2.5 text-gray-600">{[r.area, r.city].filter(Boolean).join(", ") || "—"}</td>
                            {canManageReferrals && (
                              <td className="py-1.5 px-2.5 font-mono text-indigo-700">{r.referral_code || "—"}</td>
                            )}
                            <td className="py-1.5 px-2.5">
                              {r._valid ? (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-emerald-50 text-emerald-700 font-bold border border-emerald-200">
                                  Ready
                                </span>
                              ) : (
                                <span className="inline-flex items-center px-1.5 py-0.5 rounded-md bg-red-50 text-red-700 font-semibold border border-red-200" title={r._issues.join("; ")}>
                                  {r._issues[0]}{r._issues.length > 1 ? ` (+${r._issues.length - 1})` : ""}
                                </span>
                              )}
                            </td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                    {bulkRows.length > 100 && (
                      <p className="text-[11px] text-center text-gray-400 py-2 bg-gray-50 border-t border-gray-100">
                        Showing first 100 rows of {bulkRows.length} parsed rows.
                      </p>
                    )}
                  </div>
                </div>
              )}

              <div className="flex gap-3 pt-3 border-t border-gray-100">
                <button
                  type="button"
                  onClick={closeBulkModal}
                  className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm text-gray-600 hover:bg-gray-50 cursor-pointer font-medium transition"
                >
                  Close
                </button>
                <button
                  type="button"
                  disabled={bulkUploading || (skipInvalidRows ? bulkValidRows.length === 0 : bulkRows.length === 0) || bulkRows.length > 1000}
                  onClick={handleBulkUploadSubmit}
                  className="flex-1 py-2.5 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-sm font-bold disabled:opacity-50 cursor-pointer shadow-md shadow-indigo-600/30 transition"
                >
                  {bulkUploading
                    ? "Uploading Candidates..."
                    : `Upload ${skipInvalidRows ? bulkValidRows.length : bulkRows.length} Candidate(s)`}
                </button>
              </div>
            </div>
          </div>
        )}

        {/* Dedicated Update Referral Code Modal (Backend-only separate option) */}
        {referralModalUser && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-3 sm:px-4 backdrop-blur-xs">
            <div className="bg-white rounded-2xl p-5 sm:p-6 w-full max-w-md shadow-2xl border border-gray-100">
              <div className="flex items-center justify-between mb-4 border-b border-gray-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-indigo-50 text-indigo-600 flex items-center justify-center">
                    <Tag className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 text-sm">Update Candidate Referral Code</h3>
                    <p className="text-[11px] text-gray-500">{referralModalUser.name} ({referralModalUser.phone})</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setReferralModalUser(null)}
                  className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg cursor-pointer transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div className="space-y-3">
                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Select Admin / Team Member
                  </label>
                  <select
                    value={referralTargetAdminId}
                    onChange={(e) => {
                      const id = e.target.value;
                      setReferralTargetAdminId(id);
                      const chosen = referralAdmins.find((a) => String(a.uuid) === String(id));
                      setReferralCodeInput(chosen?.referral_code || "");
                      setReferralError("");
                    }}
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-xs bg-white outline-none focus:ring-2 focus:ring-indigo-500"
                  >
                    <option value="">-- Select Admin / Team Member --</option>
                    {referralAdmins.map((a) => (
                      <option key={a.uuid} value={a.uuid}>
                        {a.name} ({(a.role || "").replace("_", " ")}) — {a.referral_code || "No Code"}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label className="block text-xs font-semibold text-gray-700 mb-1">
                    Referral Code
                  </label>
                  <input
                    type="text"
                    value={referralCodeInput}
                    onChange={(e) => {
                      const code = e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 32);
                      setReferralCodeInput(code);
                      const matched = referralAdmins.find((a) => (a.referral_code || "").toUpperCase() === code);
                      if (matched) setReferralTargetAdminId(String(matched.uuid));
                      setReferralError("");
                    }}
                    placeholder="e.g. ATS-MONU01"
                    className="w-full px-3 py-2.5 border border-gray-200 rounded-xl text-xs font-mono uppercase bg-white outline-none focus:ring-2 focus:ring-indigo-500"
                  />
                </div>

                {referralError && (
                  <p className="text-xs text-red-600 font-semibold">{referralError}</p>
                )}

                <div className="flex gap-2 pt-2 border-t border-gray-100">
                  <button
                    type="button"
                    disabled={savingReferral}
                    onClick={() => handleAssignReferral(false, referralModalUser)}
                    className="flex-1 py-2.5 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer transition disabled:opacity-50"
                  >
                    {savingReferral ? "Updating..." : "Update Referral Code"}
                  </button>
                  {referralModalUser.referredByAdminId && (
                    <button
                      type="button"
                      disabled={savingReferral}
                      onClick={() => handleAssignReferral(true, referralModalUser)}
                      className="px-3.5 py-2.5 rounded-xl text-xs font-bold border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer transition disabled:opacity-50"
                    >
                      Clear
                    </button>
                  )}
                </div>
              </div>
            </div>
          </div>
        )}

        {/* Add Candidate Modal */}
        {addModal && (
          <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 px-3 sm:px-4 backdrop-blur-xs">
            <div className="bg-white rounded-2xl p-5 sm:p-6 w-full max-w-xl shadow-2xl border border-gray-100 max-h-[92vh] overflow-y-auto [scrollbar-width:thin]">
              <div className="flex items-center justify-between mb-4 border-b border-gray-100 pb-3">
                <div className="flex items-center gap-2">
                  <div className="w-8 h-8 rounded-lg bg-blue-50 text-blue-600 flex items-center justify-center">
                    <UserPlus className="w-4 h-4" />
                  </div>
                  <div>
                    <h3 className="font-bold text-gray-900 text-base">Add New Candidate</h3>
                    <p className="text-xs text-gray-500">Register candidate profile for ATS database</p>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={closeAddModal}
                  className="p-1.5 text-gray-400 hover:text-gray-700 hover:bg-gray-100 rounded-lg cursor-pointer transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <form onSubmit={handleCreateUser} className="space-y-4">
                {Object.keys(errors).length > 0 && (
                  <div className="p-3 rounded-xl bg-red-50 border border-red-200 text-red-700 text-xs space-y-1">
                    <div className="font-bold flex items-center gap-1.5">
                      <AlertCircle className="w-4 h-4 shrink-0" />
                      <span>Please fix these errors:</span>
                    </div>
                    {Object.entries(errors).map(([k, v]) => (
                      <p key={k} className="pl-5">• {Array.isArray(v) ? v[0] : v}</p>
                    ))}
                  </div>
                )}
                {/* 1. Mandatory Identity & Contact */}
                <div className="space-y-3">
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Full Name <span className="text-red-500">*</span>
                    </label>
                    <input
                      type="text"
                      value={data.name}
                      onChange={(e) => updateAdminField(setData, setError, clearErrors, "name", e.target.value, data)}
                      placeholder="e.g. Arjun Sharma"
                      className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500 transition"
                      autoFocus
                    />
                    {errors.name && <p className="text-xs text-red-500 mt-1">{errors.name}</p>}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Phone Number (+91) <span className="text-red-500">*</span>
                      </label>
                      <input
                        type="tel"
                        value={data.phone}
                        onChange={(e) => updateAdminField(setData, setError, clearErrors, "phone", e.target.value, data)}
                        placeholder="e.g. 9876543210"
                        className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500 transition"
                      />
                      {errors.phone && <p className="text-xs text-red-500 mt-1">{errors.phone}</p>}
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Date of Birth <span className="text-red-500">*</span>
                      </label>
                      <div className="relative">
                        <input
                          type="date"
                          max={maxDobString}
                          value={data.dob}
                          onChange={(e) => {
                            setData("dob", e.target.value);
                            clearErrors("dob");
                          }}
                          className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-white transition"
                        />
                      </div>
                      {errors.dob && <p className="text-xs text-red-500 mt-1">{errors.dob}</p>}
                    </div>
                  </div>

                  {/* Qualification */}
                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Highest Qualification <span className="text-red-500">*</span>
                    </label>
                    <select
                      value={data.qualification}
                      onChange={(e) => {
                        setData("qualification", e.target.value);
                        clearErrors("qualification");
                      }}
                      className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm bg-white outline-none focus:ring-2 focus:ring-blue-500 transition"
                    >
                      <option value="">Select qualification</option>
                      {QUALIFICATIONS.map((q) => (
                        <option key={q} value={q}>
                          {q}
                        </option>
                      ))}
                    </select>

                    {data.qualification === "Other Qualification" && (
                      <input
                        type="text"
                        value={data.customQualification}
                        onChange={(e) => {
                          setData("customQualification", e.target.value);
                          clearErrors("qualification");
                        }}
                        placeholder="Specify your qualification..."
                        className="w-full mt-2 px-3.5 py-2 border border-blue-300 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500 bg-blue-50/30 transition"
                      />
                    )}
                    {errors.qualification && <p className="text-xs text-red-500 mt-1">{errors.qualification}</p>}
                  </div>
                </div>

                {/* 2. Mandatory Location Box (State -> City -> Area) */}
                <div className="bg-slate-50/90 border border-slate-200/90 rounded-2xl p-3.5 space-y-3">
                  <div className="flex items-center gap-1.5 text-xs font-bold text-slate-800">
                    <MapPin className="w-3.5 h-3.5 text-blue-600" />
                    <span>Residential Location Hierarchy (State → City → Area) <span className="text-red-500">*</span></span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {/* State */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1 uppercase tracking-wider">
                        State *
                      </label>
                      <select
                        value={data.state}
                        onChange={(e) => handleStateChange(e.target.value)}
                        className="w-full px-2.5 py-2 border border-slate-300 rounded-xl text-xs bg-white outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        {availableStates.map((st) => (
                          <option key={st} value={st}>
                            {st}
                          </option>
                        ))}
                      </select>
                      {data.state === "Other State" && (
                        <input
                          type="text"
                          value={data.customState}
                          onChange={(e) => setData("customState", e.target.value)}
                          placeholder="Type state name..."
                          className="w-full mt-1.5 px-2.5 py-1.5 border border-blue-300 rounded-lg text-xs outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                        />
                      )}
                      {errors.state && <p className="text-[11px] text-red-500 mt-0.5">{errors.state}</p>}
                    </div>

                    {/* City */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1 uppercase tracking-wider">
                        City *
                      </label>
                      <select
                        value={data.city}
                        onChange={(e) => handleCityChange(e.target.value)}
                        className="w-full px-2.5 py-2 border border-slate-300 rounded-xl text-xs bg-white outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        {availableCities.map((c) => (
                          <option key={c} value={c}>
                            {c}
                          </option>
                        ))}
                      </select>
                      {data.city === "Other City" && (
                        <input
                          type="text"
                          value={data.customCity}
                          onChange={(e) => setData("customCity", e.target.value)}
                          placeholder="Type city name..."
                          className="w-full mt-1.5 px-2.5 py-1.5 border border-blue-300 rounded-lg text-xs outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                        />
                      )}
                      {errors.city && <p className="text-[11px] text-red-500 mt-0.5">{errors.city}</p>}
                    </div>

                    {/* Area */}
                    <div>
                      <label className="block text-[11px] font-bold text-slate-600 mb-1 uppercase tracking-wider">
                        Area *
                      </label>
                      <select
                        value={data.area}
                        onChange={(e) => {
                          setData("area", e.target.value);
                          clearErrors("area");
                        }}
                        className="w-full px-2.5 py-2 border border-slate-300 rounded-xl text-xs bg-white outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        {availableAreas.map((a) => (
                          <option key={a} value={a}>
                            {a}
                          </option>
                        ))}
                      </select>
                      {data.area === "Other Area" && (
                        <input
                          type="text"
                          value={data.customArea}
                          onChange={(e) => setData("customArea", e.target.value)}
                          placeholder="Type area / colony..."
                          className="w-full mt-1.5 px-2.5 py-1.5 border border-blue-300 rounded-lg text-xs outline-none focus:ring-2 focus:ring-blue-500 bg-white"
                        />
                      )}
                      {errors.area && <p className="text-[11px] text-red-500 mt-0.5">{errors.area}</p>}
                    </div>
                  </div>
                </div>

                {/* 3. Optional Professional & Communication Information */}
                <div className="pt-1 border-t border-gray-100 space-y-3">
                  <div className="flex items-center justify-between">
                    <span className="text-[11px] font-bold text-gray-400 uppercase tracking-wider">
                      Additional Details (Optional)
                    </span>
                    <span className="text-[10px] text-gray-400">Can be filled later</span>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Email Address <span className="text-gray-400 font-normal">(Optional)</span>
                    </label>
                    <input
                      type="email"
                      value={data.email}
                      onChange={(e) => updateAdminField(setData, setError, clearErrors, "email", e.target.value, data)}
                      placeholder="e.g. arjun@example.com"
                      className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                    />
                    {errors.email && <p className="text-xs text-red-500 mt-1">{errors.email}</p>}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Target Job Title <span className="text-gray-400 font-normal">(Optional)</span>
                      </label>
                      <input
                        type="text"
                        value={data.jobTitle}
                        onChange={(e) => updateAdminField(setData, setError, clearErrors, "jobTitle", e.target.value, data)}
                        placeholder="e.g. Telecaller / Sales Exec"
                        className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
                      />
                    </div>

                    <div>
                      <label className="block text-xs font-semibold text-gray-700 mb-1">
                        Total Experience <span className="text-gray-400 font-normal">(Optional)</span>
                      </label>
                      <select
                        value={data.experience}
                        onChange={(e) => setData("experience", e.target.value)}
                        className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm bg-white outline-none focus:ring-2 focus:ring-blue-500"
                      >
                        <option value="Fresher">Fresher</option>
                        <option value="1 Year">1 Year</option>
                        <option value="2 Years">2 Years</option>
                        <option value="3+ Years">3+ Years</option>
                        <option value="5+ Years">5+ Years</option>
                      </select>
                    </div>
                  </div>

                  <div>
                    <label className="block text-xs font-semibold text-gray-700 mb-1">
                      Preferred Category <span className="text-gray-400 font-normal">(Optional)</span>
                    </label>
                    <select
                      value={data.category}
                      onChange={(e) => setData("category", e.target.value)}
                      className="w-full px-3.5 py-2.5 border border-gray-200 rounded-xl text-sm bg-white outline-none focus:ring-2 focus:ring-blue-500"
                    >
                      <option value="">Select category</option>
                      {Array.isArray(categories) && categories.map((cat) => (
                        <option key={cat.id || cat.uuid} value={cat.name}>
                          {cat.icon ? `${cat.icon} ` : ""}{cat.name}
                        </option>
                      ))}
                    </select>
                  </div>
                </div>

                <div className="flex gap-3 pt-3 border-t border-gray-100">
                  <button
                    type="button"
                    onClick={closeAddModal}
                    className="flex-1 py-2.5 border border-gray-200 rounded-xl text-sm text-gray-600 hover:bg-gray-50 cursor-pointer font-medium transition"
                  >
                    Cancel
                  </button>
                  <button
                    type="submit"
                    disabled={processing}
                    className="flex-1 py-2.5 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-sm font-bold disabled:opacity-50 cursor-pointer shadow-md shadow-blue-600/30 transition"
                  >
                    {processing ? "Adding..." : "Add Candidate"}
                  </button>
                </div>
              </form>
            </div>
          </div>
        )}

        {/* Header */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 mb-5">
          <div>
            <div className="flex items-center gap-2.5">
              <h1 className="text-xl font-extrabold text-gray-900">Registered Candidates</h1>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-800 border border-emerald-200 text-[11px] font-bold shadow-2xs">
                <span className="relative flex h-2 w-2">
                  <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                  <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-600"></span>
                </span>
                <span>Real-Time Sync</span>
              </span>
            </div>
            <p className="text-sm text-gray-500 mt-0.5">
              {users.length} total candidates ({platformCounts.web} Web, {platformCounts.app} App, {platformCounts.both} Both)
            </p>
          </div>

          <div className="flex items-center gap-2 flex-wrap">
            {/* View Format Toggle (Table vs Cards) - active when not inspecting */}
            {!selectedUser && (
              <div className="flex items-center p-1 bg-gray-100 rounded-xl border border-gray-200">
                <button
                  type="button"
                  onClick={() => setViewFormat("table")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${viewFormat === "table"
                    ? "bg-white text-gray-900 shadow-2xs"
                    : "text-gray-500 hover:text-gray-900"
                    }`}
                  title="Table View"
                >
                  <List className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Table</span>
                </button>
                <button
                  type="button"
                  onClick={() => setViewFormat("cards")}
                  className={`flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${viewFormat === "cards"
                    ? "bg-white text-gray-900 shadow-2xs"
                    : "text-gray-500 hover:text-gray-900"
                    }`}
                  title="Card View"
                >
                  <LayoutGrid className="w-3.5 h-3.5" />
                  <span className="hidden sm:inline">Cards</span>
                </button>
              </div>
            )}

            {/* Excel Export Button */}
            <button
              type="button"
              onClick={handleExportExcel}
              className="flex items-center justify-center gap-1.5 px-3.5 py-2 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs sm:text-sm font-semibold shadow-md shadow-emerald-600/25 transition cursor-pointer shrink-0"
              title="Export filtered candidates to Excel spreadsheet (.xlsx)"
            >
              <FileSpreadsheet className="w-4 h-4" />
              <span>Export Excel ({filtered.length})</span>
            </button>

            {can("add_users") && (
              <>
                <button
                  type="button"
                  onClick={openBulkModal}
                  className="flex items-center justify-center gap-1.5 px-3.5 py-2 bg-indigo-600 hover:bg-indigo-700 text-white rounded-xl text-xs sm:text-sm font-semibold shadow-md shadow-indigo-600/25 transition cursor-pointer shrink-0"
                  title="Bulk upload multiple candidates using Excel / CSV template"
                >
                  <Upload className="w-4 h-4" />
                  <span>Bulk Upload</span>
                </button>
                <button
                  type="button"
                  onClick={openAddModal}
                  className="flex items-center justify-center gap-1.5 px-3.5 py-2 bg-blue-600 hover:bg-blue-700 text-white rounded-xl text-xs sm:text-sm font-semibold shadow-md shadow-blue-600/30 transition cursor-pointer shrink-0"
                >
                  <UserPlus className="w-4 h-4" />
                  <span>Add User</span>
                </button>
              </>
            )}
          </div>
        </div>

        {/* All vs Your Scope Tab (Visible when canViewAll is true) */}
        {canViewAll && (
          <div className="flex items-center gap-1.5 p-1 bg-gray-100 rounded-xl w-fit mb-5">
            <button
              type="button"
              onClick={() => router.get(route("admin.users.index"), { scope: "all" }, { preserveState: true, preserveScroll: true })}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${scope === "all" ? "bg-white text-gray-900 shadow-xs" : "text-gray-500 hover:text-gray-900"
                }`}
            >
              All Candidates
            </button>
            <button
              type="button"
              onClick={() => router.get(route("admin.users.index"), { scope: "your" }, { preserveState: true, preserveScroll: true })}
              className={`px-4 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer ${scope === "your" ? "bg-white text-gray-900 shadow-xs" : "text-gray-500 hover:text-gray-900"
                }`}
            >
              Your Candidates
            </button>
          </div>
        )}

        {/* Filters */}
        <div className="space-y-3 mb-5">
          <div className="flex flex-col sm:flex-row gap-3">
            <div className="relative flex-1">
              <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-gray-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder="Search by name, phone, city, job role..."
                className="w-full pl-10 pr-4 py-2.5 bg-white border border-gray-200 rounded-xl text-sm outline-none focus:ring-2 focus:ring-blue-500"
              />
            </div>
            {/* Status Filter */}
            <div className="flex gap-1.5 overflow-x-auto pb-1 sm:pb-0">
              {["all", "active", "inactive"].map((s) => (
                <button
                  type="button"
                  key={s}
                  onClick={() => setStatusFilter(s)}
                  className={`px-3.5 py-2 rounded-xl text-xs font-semibold capitalize transition-all border cursor-pointer shrink-0 ${statusFilter === s
                    ? "bg-gray-900 text-white border-gray-900 shadow-xs"
                    : "bg-white text-gray-600 border-gray-200 hover:border-gray-300"
                    }`}
                >
                  {s}
                </button>
              ))}
            </div>
          </div>

          {/* Platform Filter Buttons (Web, App, Both, All) */}
          <div className="flex items-center gap-2 overflow-x-auto pb-1 pt-0.5">
            <span className="text-xs font-bold text-gray-400 uppercase tracking-wider shrink-0">
              Platform:
            </span>
            {[
              { id: "all", label: "All Platforms", count: platformCounts.all, icon: null },
              { id: "web", label: "Web Portal", count: platformCounts.web, icon: Globe, color: "text-blue-600" },
              { id: "app", label: "Mobile App", count: platformCounts.app, icon: Smartphone, color: "text-purple-600" },
              { id: "both", label: "Both (Web & App)", count: platformCounts.both, icon: RefreshCw, color: "text-emerald-600" },
            ].map((p) => {
              const IconComp = p.icon;
              const isActive = platformFilter === p.id;
              return (
                <button
                  type="button"
                  key={p.id}
                  onClick={() => setPlatformFilter(p.id)}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl text-xs font-semibold transition-all border cursor-pointer shrink-0 ${isActive
                    ? "bg-blue-600 text-white border-blue-600 shadow-xs"
                    : "bg-white text-gray-700 border-gray-200 hover:border-gray-300 hover:bg-gray-50"
                    }`}
                >
                  {IconComp && <IconComp className={`w-3.5 h-3.5 ${isActive ? "text-white" : p.color}`} />}
                  <span>{p.label}</span>
                  <span
                    className={`ml-1 text-[11px] px-1.5 py-0.2 rounded-full font-bold ${isActive ? "bg-white/20 text-white" : "bg-gray-100 text-gray-600"
                      }`}
                  >
                    {p.count}
                  </span>
                </button>
              );
            })}
          </div>
        </div>

        <div id="admin-users-split-view" className="flex flex-col-reverse lg:flex-row gap-5 items-start">
          {/* Candidates List / Cards (Left Side - Independent Scroll in View Mode) */}
          <div
            className={`w-full ${selectedUser
              ? "lg:w-1/2 xl:w-7/12 overflow-y-auto lg:h-[calc(100vh-11.5rem)] lg:max-h-[calc(100vh-11.5rem)] max-h-[65vh] pr-2 [scrollbar-width:thin] space-y-3"
              : viewFormat === "cards"
                ? "grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4"
                : "flex-1 min-w-0"
              } transition-all duration-300 ease-out`}
          >
            {/* View Mode: Render cards when inspecting or when Card View is chosen */}
            {selectedUser || viewFormat === "cards" ? (
              filtered.length === 0 ? (
                <div className="col-span-full text-center py-16 bg-white rounded-2xl border border-gray-100 text-gray-400">
                  No candidates found matching the filters
                </div>
              ) : (
                filtered.map((user) => {
                  const isSelected = selectedUser?.uuid === user.uuid;
                  const cleanPhone = (user.phone || "").replace(/\D+/g, "");
                  const waPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
                  const waUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(
                    `Hello ${user.name}, we have opportunities matching your profile at ATS.`
                  )}`;

                  return (
                    <div
                      key={user.uuid}
                      id={`admin-user-card-${user.uuid}`}
                      onClick={() => setSelectedUser(user)}
                      className={`bg-white border rounded-2xl p-4 cursor-pointer hover:shadow-md transition-all overflow-hidden break-words min-w-0 ${isSelected
                        ? "border-blue-500 ring-2 ring-blue-500/20 bg-blue-50/40 shadow-sm"
                        : "border-gray-200/90 hover:border-blue-300"
                        }`}
                    >
                      <div className="flex items-start justify-between gap-3 mb-2.5">
                        <div className="flex items-center gap-3 min-w-0 flex-1">
                          <div className="relative shrink-0">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-blue-600 to-indigo-600 flex items-center justify-center text-white text-xs font-black shadow-xs">
                              {(user.name || "C")
                                .split(" ")
                                .map((n) => n[0])
                                .join("")
                                .slice(0, 2)}
                            </div>
                            {user.presence?.is_online && (
                              <span className="absolute -bottom-0.5 -right-0.5 flex h-3 w-3">
                                <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                <span className="relative inline-flex rounded-full h-3 w-3 bg-emerald-500 border-2 border-white"></span>
                              </span>
                            )}
                          </div>
                          <div className="min-w-0 flex-1">
                            <p className="font-extrabold text-slate-900 text-sm line-clamp-2 break-words leading-tight hover:text-blue-600">
                              {user.name}
                            </p>
                            {user.presence?.is_online ? (
                              <p className="text-[11px] font-bold text-emerald-600 flex items-center gap-1 mt-0.5">
                                <span className="w-1.5 h-1.5 rounded-full bg-emerald-500 animate-pulse"></span>
                                <span className="line-clamp-1">{user.presence.status_text}</span>
                              </p>
                            ) : (
                              <p className="text-[11px] text-slate-400 line-clamp-1 mt-0.5">
                                {user.presence?.status_text || `Joined ${user.registeredAt}`}
                              </p>
                            )}
                          </div>
                        </div>

                        <div className="flex items-center gap-1.5 shrink-0 flex-wrap justify-end">
                          <span
                            className={`text-[10px] font-bold px-2 py-0.5 rounded-full capitalize ${user.status === "active"
                              ? "bg-emerald-50 text-emerald-700 border border-emerald-200"
                              : "bg-gray-100 text-gray-500 border border-gray-200"
                              }`}
                          >
                            {user.status}
                          </span>
                          {user.platform === "both" ? (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1">
                              <RefreshCw className="w-2.5 h-2.5 text-emerald-600" /> Both
                            </span>
                          ) : user.platform === "app" ? (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200 inline-flex items-center gap-1">
                              <Smartphone className="w-2.5 h-2.5 text-purple-600" /> App
                            </span>
                          ) : (
                            <span className="text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200 inline-flex items-center gap-1">
                              <Globe className="w-2.5 h-2.5 text-blue-600" /> Web
                            </span>
                          )}
                        </div>
                      </div>

                      {/* Role & Location Grid */}
                      <div className="grid grid-cols-2 gap-2 text-xs mb-3 bg-slate-50/80 p-2.5 rounded-xl border border-slate-100 min-w-0">
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                            Role & Exp
                          </span>
                          <p className="font-bold text-slate-800 text-xs whitespace-normal break-words leading-snug">
                            {user.jobTitle || "Job Seeker"}
                          </p>
                          <p className="text-[11px] text-slate-500 whitespace-normal break-words leading-tight mt-0.5">
                            {user.experience || "Fresher"} {user.qualification && user.qualification !== "—" ? `• ${user.qualification}` : ""}
                          </p>
                        </div>
                        <div className="min-w-0">
                          <span className="text-[10px] font-bold text-slate-400 uppercase tracking-wider block">
                            Location
                          </span>
                          <p className="font-medium text-slate-700 text-xs flex items-start gap-1 mt-0.5 whitespace-normal break-words leading-snug">
                            <MapPin className="w-3 h-3 text-slate-400 shrink-0 mt-0.5" />
                            <span className="break-words">
                              {user.area && user.area !== "—" ? `${user.area}, ${user.city}` : (user.city || "—")}
                            </span>
                          </p>
                        </div>
                      </div>

                      {/* Contact & Actions Footer */}
                      <div className="flex items-center justify-between text-xs pt-2.5 border-t border-slate-100 flex-wrap gap-2">
                        <div className="flex items-center gap-2">
                          <span className="font-semibold text-slate-800 text-xs flex items-center gap-1">
                            <Phone className="w-3 h-3 text-slate-400 shrink-0" />
                            {user.phone}
                          </span>
                          {cleanPhone && (
                            <div className="flex items-center gap-1" onClick={(e) => e.stopPropagation()}>
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="p-1 bg-emerald-50 hover:bg-emerald-100 text-emerald-700 rounded-md transition"
                                title="WhatsApp candidate"
                              >
                                <MessageCircle className="w-3 h-3" />
                              </a>
                              <a
                                href={`tel:${user.phone}`}
                                className="p-1 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-md transition"
                                title="Call candidate"
                              >
                                <Phone className="w-3 h-3" />
                              </a>
                            </div>
                          )}
                        </div>

                        <div className="flex items-center gap-2">
                          {user.referralCodeUsed && (
                            <span className="text-[10px] font-bold text-indigo-700 bg-indigo-50 border border-indigo-200 px-1.5 py-0.5 rounded-md inline-flex items-center gap-1">
                              <Tag className="w-2.5 h-2.5 shrink-0" />
                              {user.referralCodeUsed}
                            </span>
                          )}
                          <span className="text-[11px] font-bold text-blue-700 bg-blue-50 border border-blue-100 px-2 py-0.5 rounded-md">
                            {user.appliedCount ?? 0} applied
                          </span>
                          <span className="text-xs text-blue-600 font-bold hover:underline">
                            {isSelected ? "Inspecting →" : "View"}
                          </span>
                        </div>
                      </div>
                    </div>
                  );
                })
              )
            ) : (
              /* Full-width Data Table (when not inspecting and Table View is chosen) */
              <div className="bg-white border border-gray-200 rounded-2xl shadow-xs overflow-hidden flex flex-col">
                <div className="overflow-x-auto overflow-y-auto max-h-[calc(100vh-14.5rem)] min-h-[360px] custom-scrollbar">
                  <table className="w-full text-left border-collapse min-w-[1020px]">
                    <thead className="sticky top-0 z-10 bg-slate-100 border-b border-gray-200 text-[10px] font-bold text-gray-600 uppercase tracking-wider">
                      <tr>
                        <th className="py-3 px-3 whitespace-nowrap min-w-[145px] bg-slate-100">Candidate</th>
                        <th className="py-3 px-2.5 whitespace-nowrap min-w-[125px] bg-slate-100">Contact</th>
                        <th className="py-3 px-2.5 whitespace-nowrap min-w-[110px] bg-slate-100">Location</th>
                        <th className="py-3 px-2.5 whitespace-nowrap min-w-[145px] bg-slate-100">Role & Experience</th>
                        <th className="py-3 px-2 whitespace-nowrap min-w-[80px] text-center bg-slate-100">Platform</th>
                        <th className="py-3 px-2.5 whitespace-nowrap min-w-[135px] bg-slate-100">Activity Presence</th>
                        <th className="py-3 px-2 whitespace-nowrap min-w-[75px] text-center bg-slate-100">Status</th>
                        <th className="py-3 px-2 whitespace-nowrap min-w-[65px] text-center bg-slate-100">Applied</th>
                        <th className="py-3 px-3 whitespace-nowrap min-w-[110px] text-right bg-slate-100">Actions</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100 text-xs bg-white">
                      {filtered.map((user) => {
                        const cleanPhone = (user.phone || "").replace(/\D+/g, "");
                        const waPhone = cleanPhone.length === 10 ? `91${cleanPhone}` : cleanPhone;
                        const waUrl = `https://wa.me/${waPhone}?text=${encodeURIComponent(
                          `Hello ${user.name}, we have opportunities matching your profile at ATS.`
                        )}`;

                        return (
                          <tr
                            key={user.uuid}
                            onClick={() => setSelectedUser(user)}
                            className="hover:bg-blue-50/40 cursor-pointer transition-colors"
                          >
                            {/* Candidate info */}
                            <td className="py-2.5 px-3 whitespace-normal align-middle">
                              <div className="flex items-center gap-2">
                                <div className="relative shrink-0">
                                  <div className="w-8 h-8 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-xl flex items-center justify-center text-white text-xs font-bold shadow-xs">
                                    {(user.name || "C")
                                      .split(" ")
                                      .map((n) => n[0])
                                      .join("")
                                      .slice(0, 2)}
                                  </div>
                                  {user.presence?.is_online && (
                                    <span className="absolute -bottom-0.5 -right-0.5 flex h-2 w-2">
                                      <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                      <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500 border border-white"></span>
                                    </span>
                                  )}
                                </div>
                                <div className="min-w-0 max-w-[170px]">
                                  <p className="font-bold text-gray-900 whitespace-normal break-words hover:text-blue-600 text-xs leading-snug">
                                    {user.name}
                                  </p>
                                  <p className="text-[10px] text-gray-400 truncate mt-0.5">
                                    Joined {user.registeredAt}
                                  </p>
                                  {user.referralCodeUsed && (
                                    <span className="inline-flex items-center gap-1 mt-1 text-[10px] font-bold px-1.5 py-0.5 rounded-md bg-indigo-50 text-indigo-700 border border-indigo-200">
                                      <Tag className="w-2.5 h-2.5 shrink-0" />
                                      {user.referralCodeUsed}
                                    </span>
                                  )}
                                </div>
                              </div>
                            </td>

                            {/* Contact */}
                            <td className="py-2.5 px-2.5 whitespace-normal align-middle">
                              <p className="font-medium text-gray-800 flex items-center gap-1 text-xs">
                                <Phone className="w-3 h-3 text-gray-400 shrink-0" />
                                <span className="whitespace-nowrap">{user.phone}</span>
                              </p>
                              {user.email && user.email !== "—" && (
                                <p className="text-[10px] text-gray-400 whitespace-normal break-words max-w-[140px] mt-0.5 leading-snug" title={user.email}>
                                  {user.email}
                                </p>
                              )}
                            </td>

                            {/* Location */}
                            <td className="py-2.5 px-2.5 whitespace-normal align-middle">
                              <p className="text-gray-700 flex items-start gap-1 whitespace-normal break-words max-w-[140px] text-xs leading-snug" title={user.area && user.area !== "—" ? `${user.area}, ${user.city}` : (user.city || "—")}>
                                <MapPin className="w-3 h-3 text-gray-400 shrink-0 mt-0.5" />
                                <span>
                                  {user.area && user.area !== "—" ? `${user.area}, ${user.city}` : (user.city || "—")}
                                </span>
                              </p>
                            </td>

                            {/* Role & Experience */}
                            <td className="py-2.5 px-2.5 whitespace-normal align-middle">
                              <p className="font-semibold text-gray-800 whitespace-normal break-words max-w-[170px] text-xs leading-snug" title={user.jobTitle || "Job Seeker"}>
                                {user.jobTitle || "Job Seeker"}
                              </p>
                              <p className="text-[10px] text-gray-500 whitespace-normal break-words max-w-[170px] leading-snug mt-0.5" title={`${user.experience || "Fresher"} ${user.qualification && user.qualification !== "—" ? `• ${user.qualification}` : ""}`}>
                                {user.experience || "Fresher"} {user.qualification && user.qualification !== "—" ? `• ${user.qualification}` : ""}
                              </p>
                            </td>

                            {/* Platform Badge */}
                            <td className="py-2.5 px-2 whitespace-nowrap text-center align-middle">
                              {user.platform === "both" ? (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                                  <RefreshCw className="w-2.5 h-2.5 text-emerald-600" /> Both
                                </span>
                              ) : user.platform === "app" ? (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-purple-50 text-purple-700 border border-purple-200">
                                  <Smartphone className="w-2.5 h-2.5 text-purple-600" /> App
                                </span>
                              ) : (
                                <span className="inline-flex items-center gap-0.5 text-[10px] font-bold px-2 py-0.5 rounded-full bg-blue-50 text-blue-700 border border-blue-200">
                                  <Globe className="w-2.5 h-2.5 text-blue-600" /> Web
                                </span>
                              )}
                            </td>

                            {/* WhatsApp Style Activity Presence */}
                            <td className="py-2.5 px-2.5 whitespace-nowrap align-middle">
                              {user.presence?.is_online ? (
                                <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs">
                                  <span className="relative flex h-2 w-2">
                                    <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                                    <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                                  </span>
                                  <span className="text-[10px] font-bold">
                                    {user.presence.status_text}
                                  </span>
                                </div>
                              ) : (
                                <div className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-slate-50 text-slate-600 border border-slate-200">
                                  <span className="w-1.5 h-1.5 rounded-full bg-slate-400"></span>
                                  <span className="text-[10px] font-medium">
                                    {user.presence?.status_text || "Offline"}
                                  </span>
                                </div>
                              )}
                            </td>

                            {/* Status */}
                            <td className="py-2.5 px-2 whitespace-nowrap text-center align-middle">
                              <span
                                className={`text-[10px] px-2 py-0.5 rounded-full font-bold capitalize ${user.status === "active"
                                  ? "bg-green-50 text-green-700 border border-green-200"
                                  : "bg-gray-100 text-gray-500 border border-gray-200"
                                  }`}
                              >
                                {user.status}
                              </span>
                            </td>

                            {/* Applied Count */}
                            <td className="py-2.5 px-2 whitespace-nowrap text-center align-middle">
                              <span className="text-[10px] font-bold text-blue-700 bg-blue-50 px-2 py-0.5 rounded-md border border-blue-100">
                                {user.appliedCount ?? 0}
                              </span>
                            </td>

                            {/* Actions (Standard Row Cell, NO overlapping sticky) */}
                            <td
                              className="py-2.5 px-3 text-right whitespace-nowrap align-middle"
                              onClick={(e) => e.stopPropagation()}
                            >
                              <div className="flex items-center justify-end gap-1">
                                {cleanPhone && (
                                  <>
                                    <a
                                      href={waUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="p-1.5 bg-green-50 hover:bg-green-100 text-green-700 rounded-lg transition"
                                      title="WhatsApp candidate"
                                    >
                                      <MessageCircle className="w-3.5 h-3.5" />
                                    </a>
                                    <a
                                      href={`tel:${user.phone}`}
                                      className="p-1.5 bg-blue-50 hover:bg-blue-100 text-blue-700 rounded-lg transition"
                                      title={`Call ${user.phone}`}
                                    >
                                      <Phone className="w-3.5 h-3.5" />
                                    </a>
                                  </>
                                )}
                                {canManageReferrals && (
                                  <button
                                    type="button"
                                    onClick={() => openReferralModal(user)}
                                    className="p-1.5 bg-indigo-50 hover:bg-indigo-100 text-indigo-700 rounded-lg transition cursor-pointer"
                                    title="Update Referral Code"
                                  >
                                    <Tag className="w-3.5 h-3.5" />
                                  </button>
                                )}
                                <button
                                  type="button"
                                  onClick={() => setSelectedUser(user)}
                                  className="px-2.5 py-1 bg-gray-100 hover:bg-gray-200 text-gray-700 rounded-lg text-xs font-semibold transition cursor-pointer"
                                >
                                  View
                                </button>
                              </div>
                            </td>
                          </tr>
                        );
                      })}

                      {filtered.length === 0 && (
                        <tr>
                          <td colSpan={9} className="text-center py-16 text-gray-400">
                            No candidates found matching the filters
                          </td>
                        </tr>
                      )}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>

          {/* Candidate Drawer Panel (Independent Smooth Scroll & Distinct Contrast Header) */}
          {selectedUser && (
            <div
              id="admin-user-detail-panel"
              className="w-full lg:w-1/2 xl:w-5/12 shrink-0 bg-white border-2 border-blue-400/80 rounded-3xl overflow-hidden flex flex-col lg:sticky lg:top-3 lg:h-[calc(100vh-11.5rem)] lg:max-h-[calc(100vh-11.5rem)] max-h-[75vh] shadow-2xl shadow-blue-950/20 z-20 relative"
            >
              <div className="flex items-center justify-between px-5 py-4 border-b border-slate-800 bg-gradient-to-r from-slate-900 via-blue-950 to-slate-900 text-white shrink-0">
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => setSelectedUser(null)}
                    className="text-xs font-semibold text-blue-200 hover:text-white px-2 py-1 bg-white/10 rounded-lg lg:hidden cursor-pointer"
                  >
                    ← Back
                  </button>
                  <div>
                    <h3 className="font-extrabold text-white text-sm truncate">{selectedUser.name || "Candidate"}</h3>
                    <span className="text-[10px] text-cyan-300 font-medium">Candidate Inspection Dossier</span>
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => setSelectedUser(null)}
                  className="p-1.5 text-slate-400 hover:text-white hover:bg-white/10 rounded-xl cursor-pointer shrink-0 transition"
                >
                  <X className="w-4 h-4" />
                </button>
              </div>

              <div ref={userDetailContentRef} className="overflow-y-auto flex-1 p-5 space-y-4 overscroll-contain [scrollbar-width:thin]">
                <div className="text-center">
                  <div className="relative mx-auto w-16 h-16 mb-3">
                    <div className="w-16 h-16 bg-gradient-to-br from-blue-500 to-indigo-600 rounded-2xl flex items-center justify-center text-white text-xl font-bold shadow-md shadow-blue-500/20">
                      {(selectedUser.name || "C")
                        .split(" ")
                        .map((n) => n[0])
                        .join("")
                        .slice(0, 2)}
                    </div>
                    {selectedUser.presence?.is_online && (
                      <span className="absolute -bottom-1 -right-1 flex h-4 w-4">
                        <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                        <span className="relative inline-flex rounded-full h-4 w-4 bg-emerald-500 border-2 border-white"></span>
                      </span>
                    )}
                  </div>
                  <p className="font-bold text-gray-900 text-base">{selectedUser.name}</p>

                  {/* WhatsApp Style Presence Status */}
                  <div className="mt-1 mb-2">
                    {selectedUser.presence?.is_online ? (
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 shadow-2xs">
                        <span className="relative flex h-2 w-2">
                          <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
                          <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
                        </span>
                        <span className="text-xs font-bold">{selectedUser.presence.status_text}</span>
                      </div>
                    ) : (
                      <div className="inline-flex items-center gap-1.5 px-3 py-1 rounded-full bg-slate-50 text-slate-600 border border-slate-200">
                        <span className="w-2 h-2 rounded-full bg-slate-400"></span>
                        <span className="text-xs font-medium">{selectedUser.presence?.status_text || "Offline"}</span>
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-center gap-1.5 mt-1.5 flex-wrap">
                    <span
                      className={`text-xs px-2.5 py-0.5 rounded-full font-semibold ${selectedUser.status === "active"
                        ? "bg-green-50 text-green-700"
                        : "bg-gray-100 text-gray-500"
                        }`}
                    >
                      {selectedUser.status}
                    </span>
                    {selectedUser.platform === "both" ? (
                      <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-emerald-50 text-emerald-700 border border-emerald-200 inline-flex items-center gap-1">
                        <RefreshCw className="w-3 h-3 text-emerald-600" /> Both (Web & App)
                      </span>
                    ) : selectedUser.platform === "app" ? (
                      <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-purple-50 text-purple-700 border border-purple-200 inline-flex items-center gap-1">
                        <Smartphone className="w-3 h-3 text-purple-600" /> Mobile App
                      </span>
                    ) : (
                      <span className="text-xs px-2.5 py-0.5 rounded-full font-bold bg-blue-50 text-blue-700 border border-blue-200 inline-flex items-center gap-1">
                        <Globe className="w-3 h-3 text-blue-600" /> Web Portal
                      </span>
                    )}
                  </div>
                </div>

                <div className="space-y-2.5">
                  {[
                    { label: "Phone", val: selectedUser.phone },
                    { label: "Email", val: selectedUser.email && selectedUser.email !== "—" ? selectedUser.email : "Not Provided (Optional)" },
                    { label: "Date of Birth", val: selectedUser.dob || "—" },
                    { label: "Qualification", val: selectedUser.qualification || "—" },
                    { label: "State", val: selectedUser.state || "—" },
                    { label: "City & Area", val: selectedUser.area && selectedUser.area !== "—" ? `${selectedUser.area}, ${selectedUser.city}` : (selectedUser.city || "—") },
                    { label: "Job Title", val: selectedUser.jobTitle || "—" },
                    { label: "Experience", val: selectedUser.experience || "—" },
                    { label: "Platform", val: selectedUser.platform === "both" ? "Both (Web & App)" : (selectedUser.platform === "app" ? "Mobile App" : "Web Portal") },
                    { label: "Registered Via", val: (selectedUser.registeredFrom || "web").toUpperCase() },
                    { label: "Web Activity (WhatsApp)", val: selectedUser.presence?.web_last_seen || selectedUser.webLastActive || "Never active" },
                    { label: "App Activity (WhatsApp)", val: selectedUser.presence?.app_last_seen || selectedUser.appLastActive || "Never active" },
                    { label: "Applied Jobs", val: `${selectedUser.appliedCount ?? 0} jobs` },
                    { label: "Referral Code Used", val: selectedUser.referralCodeUsed || "Not Used" },
                    {
                      label: "Referred By",
                      val: selectedUser.referredByAdminName
                        ? `${selectedUser.referredByAdminName} (${(selectedUser.referredByAdminRole || "").replace("_", " ")})`
                        : "—",
                    },
                    ...(selectedUser.referralFilledByName
                      ? [{ label: "Referral Filled By", val: selectedUser.referralFilledByName }]
                      : []),
                    { label: "Joined", val: selectedUser.registeredAt },
                  ].map((r) => (
                    <div key={r.label} className="flex justify-between gap-2">
                      <p className="text-xs text-gray-400 font-medium shrink-0">{r.label}</p>
                      <p className="text-xs font-semibold text-gray-900 text-right">{r.val}</p>
                    </div>
                  ))}
                </div>

                {canManageReferrals && (
                  <div className="mt-4 pt-4 border-t border-gray-100">
                    <p className="text-xs font-bold text-indigo-700 uppercase tracking-wider mb-2.5 flex items-center gap-1.5">
                      <Tag className="w-3.5 h-3.5" />
                      Fill / Update Referral Code
                    </p>
                    <p className="text-[11px] text-gray-500 mb-2.5 leading-snug">
                      Assign or update referral attribution for this candidate under any Admin or Team Member.
                    </p>
                    <div className="space-y-2.5">
                      <select
                        value={referralTargetAdminId}
                        onChange={(e) => {
                          const id = e.target.value;
                          setReferralTargetAdminId(id);
                          const chosen = referralAdmins.find((a) => String(a.uuid) === String(id));
                          setReferralCodeInput(chosen?.referral_code || "");
                          setReferralError("");
                        }}
                        className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs bg-white outline-none focus:ring-2 focus:ring-indigo-500"
                      >
                        <option value="">-- Select Admin / Team Member --</option>
                        {referralAdmins.map((a) => (
                          <option key={a.uuid} value={a.uuid}>
                            {a.name} ({(a.role || "").replace("_", " ")}) — {a.referral_code || "No Code"}
                          </option>
                        ))}
                      </select>
                      <input
                        type="text"
                        value={referralCodeInput}
                        onChange={(e) => {
                          const code = e.target.value.toUpperCase().replace(/[^A-Z0-9_-]/g, "").slice(0, 32);
                          setReferralCodeInput(code);
                          const matched = referralAdmins.find((a) => (a.referral_code || "").toUpperCase() === code);
                          if (matched) setReferralTargetAdminId(String(matched.uuid));
                          setReferralError("");
                        }}
                        placeholder="Or enter referral code (e.g. ATS-MONU01)"
                        className="w-full px-3 py-2 border border-gray-200 rounded-xl text-xs font-mono uppercase bg-white outline-none focus:ring-2 focus:ring-indigo-500"
                      />
                      {referralError && (
                        <p className="text-[11px] text-red-600 font-semibold">{referralError}</p>
                      )}
                      <div className="flex gap-2">
                        <button
                          type="button"
                          disabled={savingReferral}
                          onClick={() => handleAssignReferral(false)}
                          className="flex-1 py-2 rounded-xl text-xs font-bold bg-indigo-600 hover:bg-indigo-700 text-white cursor-pointer transition disabled:opacity-50"
                        >
                          {savingReferral ? "Saving..." : "Save Referral"}
                        </button>
                        {selectedUser.referredByAdminId && (
                          <button
                            type="button"
                            disabled={savingReferral}
                            onClick={() => handleAssignReferral(true)}
                            className="px-3 py-2 rounded-xl text-xs font-bold border border-red-200 text-red-600 hover:bg-red-50 cursor-pointer transition disabled:opacity-50"
                          >
                            Clear
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                )}
              </div>

              {can("status_users") && (
                <div className="p-4 border-t border-gray-100 bg-gray-50/50 shrink-0">
                  <button
                    type="button"
                    onClick={() => handleToggleStatus(selectedUser.uuid)}
                    className={`w-full py-2.5 rounded-xl text-sm font-bold cursor-pointer transition ${selectedUser.status === "active"
                      ? "bg-red-50 text-red-600 hover:bg-red-100"
                      : "bg-green-50 text-green-700 hover:bg-green-100"
                      }`}
                  >
                    {selectedUser.status === "active" ? "Deactivate User" : "Activate User"}
                  </button>
                </div>
              )}

              {/* Floating Bottom-Center Scroll Indicator Button */}
              <ViewScrollIndicator containerRef={userDetailContentRef} bottomOffsetClass="bottom-18 sm:bottom-20" />
            </div>
          )}
        </div>
      </div>
    </>
  );
}

Users.layout = (page) => <SidebarLayout>{page}</SidebarLayout>;