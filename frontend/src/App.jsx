import { useEffect } from "react";
import { Route, Routes, useLocation, useNavigate } from "react-router-dom";
import { ShieldCheck } from "lucide-react";
import { useAuth } from "./auth.jsx";
import { AdminDashboard } from "./pages/AdminDashboard.jsx";
import DirectoryPage from "./pages/DirectoryPage.jsx";
import FindPage from "./pages/FindPage.jsx";
import { Footer } from "./pages/Footer.jsx";
import HomePage from "./pages/HomePage.jsx";
import { LoginPage } from "./authpages/LoginPage.jsx";
import { NotFound } from "./pages/NotFound.jsx";
import ProfilePage from "./pages/ProfilePage.jsx";
import { RepresentativeDashboard } from "./pages/RepresentativeDashboard.jsx";
import { SubscriptionCheckout } from "./pages/SubscriptionCheckout.jsx";
import OnboardingFlow from "./SignInPages/OnboardingFlow.jsx";
import { Header, PostCategoryBar } from "./components/PublicComponents.jsx";

export default function App() {
  const location = useLocation();
  const navigate = useNavigate();
  const { signOut } = useAuth();
  const isRegistrationPage = location.pathname === "/register";
  const isHomePage = location.pathname === "/";

  useEffect(() => {
    let handlingUnauthorized = false;
    const handleUnauthorized = () => {
      if (handlingUnauthorized || ["/login", "/register"].includes(location.pathname)) return;
      handlingUnauthorized = true;
      const returnTo = `${location.pathname}${location.search}${location.hash}`;
      signOut();
      navigate("/login", {
        replace: true,
        state: { returnTo, sessionExpired: true },
      });
    };
    window.addEventListener("tpf:unauthorized", handleUnauthorized);
    return () => window.removeEventListener("tpf:unauthorized", handleUnauthorized);
  }, [location.hash, location.pathname, location.search, navigate, signOut]);

  return (
    <>
      {!isRegistrationPage && <Header />}
      {!isRegistrationPage && (
        <div className="flex min-h-[38px] items-center justify-center gap-[7px] bg-[#f3ecdc] px-3.5 py-2 text-center text-xs font-semibold tracking-[.1px] text-[#79643e] max-[680px]:text-[11px]">
          <ShieldCheck size={13} /> Paid representatives can publish and update
          their public profiles.
        </div>
      )}
      {!isRegistrationPage && isHomePage && <PostCategoryBar />}
      <Routes>
        <Route path="/" element={<HomePage />} />
        <Route path="/directory" element={<DirectoryPage />} />
        <Route path="/find" element={<FindPage />} />
        <Route path="/state/:name" element={<FindPage />} />
        <Route path="/profile/:id" element={<ProfilePage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/register" element={<OnboardingFlow />} />
        <Route path="/dashboard" element={<RepresentativeDashboard />} />
        <Route path="/admin" element={<AdminDashboard />} />
        <Route path="*" element={<NotFound />} />
        <Route path="/subscription-checkout" element={<SubscriptionCheckout />} />
      </Routes>
      {!isRegistrationPage && <Footer />}
    </>
  );
}
