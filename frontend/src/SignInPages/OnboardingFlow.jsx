import { useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { apiRequest, useAuth } from "../auth.jsx";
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
        }),
      });
      signIn(result.accessToken, {
        email: formData.email.trim().toLowerCase(),
        role: result.role,
        status: result.status,
      });
      navigate("/dashboard", { replace: true });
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
        <p className="mt-4 text-center text-sm text-gray-600">
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
      )}
    </AuthLayout>
  );
}
