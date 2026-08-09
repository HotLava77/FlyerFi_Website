import { Switch, Route } from "wouter";
import { queryClient } from "./lib/queryClient";
import { QueryClientProvider } from "@tanstack/react-query";
import { Toaster } from "@/components/ui/toaster";
import { TooltipProvider } from "@/components/ui/tooltip";
import NotFound from "@/pages/not-found";
import LandingPage from "@/pages/landing";
import BecomeContractor from "@/pages/public/BecomeContractor";
import HowItWorks from "@/pages/public/HowItWorks";
import LandingPageView from "@/pages/public/LandingPageView";
import DashboardPage from "@/pages/dashboard"; 
import CreateCampaignPage from "@/pages/create-campaign";
import LoginPage from "@/pages/auth/login";
import RegisterPage from "@/pages/auth/register";
import SitemapPage from "@/pages/sitemap";
import PrivacyPolicy from "@/pages/public/PrivacyPolicy";
import TermsConditions from "@/pages/public/TermsConditions";

// Contractor Pages
import ContractorHome from "@/pages/contractor/ContractorHome";
import ContractorJobs from "@/pages/contractor/ContractorJobs";
import ContractorJobDetail from "@/pages/contractor/ContractorJobDetail";
import ContractorActiveJob from "@/pages/contractor/ContractorActiveJob";
import ContractorWallet from "@/pages/contractor/ContractorWallet";
import ContractorProfile from "@/pages/contractor/ContractorProfile";
import ContractorOnboarding from "@/pages/contractor/ContractorOnboarding";

// Admin Pages
import AdminDashboard from "@/pages/admin/AdminDashboard";
import AdminCampaigns from "@/pages/admin/AdminCampaigns";
import AdminContractors from "@/pages/admin/AdminContractors";
import AdminProofReview from "@/pages/admin/AdminProofReview";
import AdminWithdrawals from "@/pages/admin/AdminWithdrawals";
import AdminAnalytics from "@/pages/admin/AdminAnalytics";

// Phase 4 Pages
import ContractorLeaderboard from "@/pages/contractor/leaderboard";
import CampaignAnalytics from "@/pages/client/campaign-analytics";
import ClientCampaigns from "@/pages/client/campaigns";
import DashboardAnalytics from "@/pages/client/dashboard-analytics";
import CampaignTemplates from "@/pages/client/campaign-templates";
import AdminCampaignsAdvanced from "@/pages/admin/campaigns-advanced";

// Gamification Pages
import ScavengerHuntPage from "@/pages/public/scavenger-hunt";
import ClientGamificationPage from "@/pages/client/compete";
import AdminGamificationPage from "@/pages/admin/gamification";

// Resident Scan Platform
import ResidentMap from "@/pages/resident/ResidentMap";
import ResidentMap3D from "@/pages/resident/ResidentMap3D";
import AdminFFDashboard from "@/pages/admin/AdminFFDashboard";
import AdminFFBusinesses from "@/pages/admin/AdminFFBusinesses";
import AdminFFResidents from "@/pages/admin/AdminFFResidents";
import AdminFFRewards from "@/pages/admin/AdminFFRewards";
import AdminFFEvents from "@/pages/admin/AdminFFEvents";

import { PWAInstallPrompt } from "@/components/pwa-install-prompt";
import { OfflineIndicator } from "@/components/offline-indicator";

import "@fontsource/inter/400.css";
import "@fontsource/inter/600.css";
import "@fontsource/inter/700.css";
import "@fontsource/inter/800.css";

function Router() {
  return (
    <Switch>
      <Route path="/" component={LandingPage} />
      <Route path="/sitemap" component={SitemapPage} />
      <Route path="/demo" component={SitemapPage} />
      <Route path="/become-a-contractor" component={BecomeContractor} />
      <Route path="/how-it-works" component={HowItWorks} />
      <Route path="/privacy" component={PrivacyPolicy} />
      <Route path="/terms" component={TermsConditions} />
      <Route path="/lp/:slug" component={LandingPageView} />
      <Route path="/login" component={LoginPage} />
      <Route path="/auth/login" component={LoginPage} />
      <Route path="/register" component={RegisterPage} />
      <Route path="/auth/register" component={RegisterPage} />
      <Route path="/dashboard" component={DashboardPage} />
      <Route path="/dashboard/create" component={CreateCampaignPage} />
      <Route path="/dashboard/campaigns/:id/analytics" component={CampaignAnalytics} />
      <Route path="/dashboard/campaigns" component={ClientCampaigns} />
      <Route path="/dashboard/analytics" component={DashboardAnalytics} />
      <Route path="/dashboard/templates" component={CampaignTemplates} />
      <Route path="/dashboard/compete" component={ClientGamificationPage} />
      <Route path="/hunt" component={ScavengerHuntPage} />
      
      {/* Contractor Routes */}
      <Route path="/app" component={ContractorHome} />
      <Route path="/app/jobs" component={ContractorJobs} />
      <Route path="/app/jobs/:id" component={ContractorJobDetail} />
      <Route path="/app/jobs/:id/active" component={ContractorActiveJob} />
      <Route path="/app/wallet" component={ContractorWallet} />
      <Route path="/app/profile" component={ContractorProfile} />
      <Route path="/app/onboarding" component={ContractorOnboarding} />
      <Route path="/app/leaderboard" component={ContractorLeaderboard} />

      {/* Admin Routes */}
      <Route path="/admin" component={AdminDashboard} />
      <Route path="/admin/campaigns" component={AdminCampaigns} />
      <Route path="/admin/contractors" component={AdminContractors} />
      <Route path="/admin/proof-review" component={AdminProofReview} />
      <Route path="/admin/withdrawals" component={AdminWithdrawals} />
      <Route path="/admin/analytics" component={AdminAnalytics} />
      <Route path="/admin/campaigns/search" component={AdminCampaignsAdvanced} />
      <Route path="/admin/gamification" component={AdminGamificationPage} />
      <Route path="/admin/scan" component={AdminFFDashboard} />
      <Route path="/admin/scan/businesses" component={AdminFFBusinesses} />
      <Route path="/admin/scan/residents" component={AdminFFResidents} />
      <Route path="/admin/scan/rewards" component={AdminFFRewards} />
      <Route path="/admin/scan/events" component={AdminFFEvents} />

      {/* Resident Scan Map PWA */}
      <Route path="/resident" component={ResidentMap} />
      <Route path="/resident/3d" component={ResidentMap3D} />

      <Route component={NotFound} />
    </Switch>
  );
}

function App() {
  return (
    <QueryClientProvider client={queryClient}>
      <TooltipProvider>
        <Toaster />
        <Router />
        <PWAInstallPrompt />
        <OfflineIndicator />
      </TooltipProvider>
    </QueryClientProvider>
  );
}

export default App;
