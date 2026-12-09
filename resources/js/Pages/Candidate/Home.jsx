import React, { useState } from "react";
import HomepageLayout from "@/Layouts/HomepageLayout";
import HeroSection from "@/Components/Home/HeroSection";
import StatsSection from "@/Components/Home/StatsSection";
import QuickActionsSection from "@/Components/Home/QuickActionsSection";
import RecommendedJobsSection from "@/Components/Home/RecommendedJobsSection";
import RecentJobsSection from "@/Components/Home/RecentJobsSection";
import FeaturesSection from "@/Components/Home/FeaturesSection";
import TopCompaniesSection from "@/Components/Home/TopCompaniesSection";
import TrendingSkillsSection from "@/Components/Home/TrendingSkillsSection";
import TestimonialsSection from "@/Components/Home/TestimonialsSection";
import PartnersSection from "@/Components/Home/PartnersSection";
import CTASection from "@/Components/Home/CTASection";
import JobDetailModal from "@/Components/Candidate/JobDetailModal";
import CandidateLoginModal from "@/Components/Candidate/CandidateLoginModal";
import EligibilityAlertModal from "@/Components/Candidate/EligibilityAlertModal";
import { checkJobEligibility } from "@/Utils/jobHelpers";
import { usePage, Head, router } from "@inertiajs/react";

export default function Homepage() {
  const {
    auth,
    stats,
    recentJobs = [],
    recommendedJobs = [],
    isLoggedIn = false,
    candidateProfile = null,
    categories = [],
    topCompanies = [],
    trendingSkills = [],
    testimonials = [],
    partners = [],
  } = usePage().props;

  const [selectedJob, setSelectedJob] = useState(null);
  const [loginModalOpen, setLoginModalOpen] = useState(false);
  const [pendingJobForApply, setPendingJobForApply] = useState(null);
  const [activeUser, setActiveUser] = useState(auth?.user || null);
  const [ineligibleModal, setIneligibleModal] = useState({ isOpen: false, job: null, eligibility: null });

  const currentUser = activeUser || auth?.user || candidateProfile;
  const userIsLoggedIn = isLoggedIn || Boolean(auth?.user) || Boolean(activeUser);

  // Ensure job posts are strictly displayed in descending order (newest first, limited to top 6)
  const sortedRecentJobs = [...recentJobs].sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0)).slice(0, 6);
  const sortedRecommendedJobs = [...recommendedJobs].sort((a, b) => (Number(b.id) || 0) - (Number(a.id) || 0));

  const handleSelectJob = (job) => {
    setSelectedJob(job);
  };

  const handleIneligible = (job, eligibility) => {
    setIneligibleModal({ isOpen: true, job, eligibility });
  };

  const handleApplyJob = (job) => {
    const jobKey = job.uuid || job.id;
    if (userIsLoggedIn) {
      const eligibility = checkJobEligibility(job, currentUser);
      if (eligibility.isRestricted) {
        setIneligibleModal({ isOpen: true, job, eligibility });
        return;
      }
      router.visit(`/apply/${jobKey}`);
    } else {
      setPendingJobForApply(job);
      setLoginModalOpen(true);
    }
  };

  const handleRequireLogin = (job) => {
    // Open login modal and keep track of job for immediate redirect to /apply/{id} after login
    setPendingJobForApply(job);
    setLoginModalOpen(true);
  };

  const handleLoginSuccess = (user) => {
    setActiveUser(user);
    const targetJob = pendingJobForApply || selectedJob;
    if (targetJob) {
      const eligibility = checkJobEligibility(targetJob, user);
      if (eligibility.isRestricted) {
        setLoginModalOpen(false);
        setPendingJobForApply(null);
        setIneligibleModal({ isOpen: true, job: targetJob, eligibility });
        return;
      }
      const jobKey = targetJob.uuid || targetJob.id;
      setLoginModalOpen(false);
      setSelectedJob(null);
      setPendingJobForApply(null);
      router.visit(`/apply/${jobKey}`);
    } else {
      setLoginModalOpen(false);
    }
  };

  return (
    <HomepageLayout>
      <Head>
        <title>ATS - Direct Hiring Job Portal in India | 100% Free for Job Seekers</title>
        <meta
          name="description"
          content="Find verified jobs across India with transparent salary and zero consultancy fees. Apply directly to top companies in Jaipur, Delhi NCR, Mumbai, Bengaluru, Pune, and remote."
        />
        <meta
          name="keywords"
          content="ATS, ATS Job Portal, ATS Technology Hiring, Jobs in India, Direct Hiring, Verified Jobs, Jobs in Jaipur, Jobs in Delhi NCR, Jobs in Mumbai, Jobs in Bengaluru, Freshers Jobs, Telecaller Jobs, Sales Jobs, IT Jobs, Free Job Search"
        />
      </Head>

      {/* Hero Section Banner */}
      <HeroSection user={activeUser || auth?.user} />

      <div className="px-4 sm:px-6 space-y-10 sm:space-y-14 max-w-7xl mx-auto py-8">
        {/* Stats Strip */}
        <StatsSection stats={stats} />

        {/* Quick Actions - Only shown after login */}
        {userIsLoggedIn && <QuickActionsSection />}

        {/* 1. Recommended Jobs Section (Only visible when logged in) */}
        {userIsLoggedIn && (
          <RecommendedJobsSection
            recommendedJobs={sortedRecommendedJobs}
            isLoggedIn={userIsLoggedIn}
            candidateProfile={currentUser}
            onSelectJob={handleSelectJob}
            onApplyJob={handleApplyJob}
            onIneligible={handleIneligible}
          />
        )}

        {/* 2. Recent Jobs Openings */}
        <RecentJobsSection
          recentJobs={sortedRecentJobs}
          isLoggedIn={userIsLoggedIn}
          candidateProfile={currentUser}
          onSelectJob={handleSelectJob}
          onApplyJob={handleApplyJob}
          onIneligible={handleIneligible}
        />

        {/* 3. Browse by Category */}
        <FeaturesSection categories={categories} />

        {/* 4. Top Companies Hiring */}
        <TopCompaniesSection topCompanies={topCompanies} />

        {/* 5. Top Trending Skills */}
        <TrendingSkillsSection trendingSkills={trendingSkills} />

        {/* 6. Testimonials */}
        <TestimonialsSection testimonials={testimonials} />

        {/* 6B. ATS Partners (Right after Loved by Job Seekers) */}
        <PartnersSection partners={partners} />

        {/* 7. Call To Action Banner */}
        <CTASection user={activeUser || auth?.user} />
      </div>

      {/* Job Details Modal */}
      <JobDetailModal
        job={selectedJob}
        isOpen={Boolean(selectedJob)}
        onClose={() => setSelectedJob(null)}
        isLoggedIn={userIsLoggedIn}
        user={activeUser || auth?.user}
        onRequireLogin={handleRequireLogin}
        onApplicationSuccess={(job) => {
          // Update local status of job
          if (selectedJob && (selectedJob.uuid === job.uuid || selectedJob.id === job.id)) {
            setSelectedJob({ ...selectedJob, is_applied: true });
          }
        }}
      />

      {/* Inline Candidate Phone & OTP Login Modal */}
      <CandidateLoginModal
        isOpen={loginModalOpen}
        onClose={() => {
          setLoginModalOpen(false);
          setPendingJobForApply(null);
        }}
        onSuccess={handleLoginSuccess}
        jobTitle={pendingJobForApply?.title || selectedJob?.title || ""}
        jobKey={pendingJobForApply ? (pendingJobForApply.uuid || pendingJobForApply.id) : (selectedJob ? (selectedJob.uuid || selectedJob.id) : "")}
      />

      {/* Qualification Ineligible Alert Modal */}
      <EligibilityAlertModal
        isOpen={ineligibleModal.isOpen}
        onClose={() => setIneligibleModal({ isOpen: false, job: null, eligibility: null })}
        job={ineligibleModal.job}
        eligibility={ineligibleModal.eligibility}
      />
    </HomepageLayout>
  );
}
