import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import {
  administrativeLocationFromResponse,
  apiRequest,
  useAuth,
} from "../auth.jsx";
import AuthLayout from "./AuthLayout";
import StepCredentials from "./StepCredentials";
import StepName from "./StepName";
import StepLocation from "./StepLocation";
import StepProfile from "./StepProfile";

const TOTAL_STEPS = 4;

export default function OnboardingFlow() {
  const navigate = useNavigate();
  const { signIn } = useAuth();
  const [step, setStep] = useState(1);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [locating, setLocating] = useState(false);
  const [locationError, setLocationError] = useState("");
  const [resolvedLocation, setResolvedLocation] = useState(null);
  const [coordinates, setCoordinates] = useState(null);
  const [formData, setFormData] = useState({
    email: "",
    password: "",
    confirmPassword: "",
    firstName: "",
    lastName: "",
    country: "India",
    city: "",
  });

  const updateFields = (fields) => {
    setFormData((previous) => ({ ...previous, ...fields }));
  };

  const nextStep = () => setStep((current) => Math.min(current + 1, TOTAL_STEPS));
  const previousStep = () => setStep((current) => Math.max(current - 1, 1));

  function locateAccount() {
    setLocationError("");
    if (!navigator.geolocation) {
      setLocationError("This browser does not support location access.");
      return;
    }

    setLocating(true);
    navigator.geolocation.getCurrentPosition(
      async ({ coords }) => {
        try {
          const location = await apiRequest("public/boundaries/locate", {
            method: "POST",
            body: JSON.stringify({
              latitude: coords.latitude,
              longitude: coords.longitude,
            }),
          });
          setCoordinates({
            latitude: coords.latitude,
            longitude: coords.longitude,
          });
          setResolvedLocation(location);
          const district = location.district?.name || location.municipality?.name || "";
          const state = location.state?.name || "";
          updateFields({
            country: "India",
            city: [district, state].filter(Boolean).join(", "),
          });
        } catch (cause) {
          setLocationError(cause.message || "Could not match your location to a boundary.");
        } finally {
          setLocating(false);
        }
      },
      (cause) => {
        const messages = {
          1: "Location access was denied. Allow location access in your browser and try again.",
          2: "Your location could not be determined. Please try again.",
          3: "Location request timed out. Please try again.",
        };
        setLocationError(messages[cause.code] || "Could not access your current location.");
        setLocating(false);
      },
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 60000 },
    );
  }

  async function createAccount() {
    setError("");
    setBusy(true);
    try {
      const result = await apiRequest("auth/signup", {
        method: "POST",
        body: JSON.stringify({
          email: formData.email,
          password: formData.password,
          firstName: formData.firstName,
          lastName: formData.lastName,
          country: formData.country,
          city: formData.city,
          ...(coordinates || {}),
        }),
      });
      signIn(result.accessToken, {
        email: formData.email.trim().toLowerCase(),
        role: result.role,
        status: result.status,
        location: administrativeLocationFromResponse(result) || resolvedLocation,
      });
      navigate("/", { replace: true });
    } catch (cause) {
      setError(cause.message);
    } finally {
      setBusy(false);
    }
  }

  const stepConfig = {
    1: {
      title: "Create your account",
      subtitle: "Start with your email and a secure password.",
      component: (
        <StepCredentials
          data={formData}
          updateFields={updateFields}
          onLocate={locateAccount}
          locating={locating}
          locationError={locationError}
          resolvedLocation={resolvedLocation}
          onNext={nextStep}
        />
      ),
    },
    2: {
      title: "What’s your name?",
      subtitle: "Use your name so people can recognize you.",
      component: (
        <StepName
          data={formData}
          updateFields={updateFields}
          onNext={nextStep}
        />
      ),
    },
    3: {
      title: "Where are you based?",
      subtitle: "Set your location to explore public profiles near you.",
      component: (
        <StepLocation
          data={formData}
          updateFields={updateFields}
          onNext={nextStep}
        />
      ),
    },
    4: {
      title: "Ready to join?",
      subtitle: "Review your details before creating your free account.",
      component: (
        <StepProfile
          data={formData}
          resolvedLocation={resolvedLocation}
          error={error}
          busy={busy}
          onFinish={createAccount}
        />
      ),
    },
  };
  const current = stepConfig[step];

  return (
    <AuthLayout
      title={current.title}
      subtitle={current.subtitle}
      step={step}
      totalSteps={TOTAL_STEPS}
      onBack={previousStep}
    >
      {current.component}
      {step === 1 && (
        <p className="mt-4 text-center text-sm text-[#7b857b]">
          Already have an account?{" "}
          <Link to="/login" className="font-bold text-[#264d3a] hover:text-[#183b2c]">
            Sign in
          </Link>
        </p>
      )}
    </AuthLayout>
  );
}
