// src/features/onboarding/OnboardingFlow.jsx
import { useState } from 'react';
import AuthLayout from './AuthLayout';
import StepCredentials from './StepCredentials';
import StepName from './StepName';
import StepLocation from './StepLocation';
import StepProfile from './StepProfile';

const TOTAL_STEPS = 4; // Expand to 6 as you add Verification & Preferences

export default function OnboardingFlow() {
  const [step, setStep] = useState(1);
  const [formData, setFormData] = useState({
    email: '',
    password: '',
    firstName: '',
    lastName: '',
    country: 'India',
    city: '',
    isStudent: false,
    jobTitle: '',
    company: '',
    school: '',
    degree: '',
    startYear: '',
    endYear: '',
  });

  const updateFields = (fields) => {
    setFormData((prev) => ({ ...prev, ...fields }));
  };

  const nextStep = () => setStep((s) => Math.min(s + 1, TOTAL_STEPS));
  const prevStep = () => setStep((s) => Math.max(s - 1, 1));

  const handleFinalSubmit = async () => {
    console.log('Final payload ready for API:', formData);
    // Call your POST /api/onboarding/complete endpoint here
  };

  const stepConfig = {
    1: {
      title: 'Make the most of your professional life',
      subtitle: 'Create your account to get started.',
      component: (
        <StepCredentials
          data={formData}
          updateFields={updateFields}
          onNext={nextStep}
        />
      ),
    },
    2: {
      title: 'What’s your name?',
      subtitle: 'Use your real name so people can recognize you.',
      component: (
        <StepName
          data={formData}
          updateFields={updateFields}
          onNext={nextStep}
        />
      ),
    },
    3: {
      title: 'Welcome! What’s your location?',
      subtitle: 'See people, jobs, and news near you.',
      component: (
        <StepLocation
          data={formData}
          updateFields={updateFields}
          onNext={nextStep}
        />
      ),
    },
    4: {
      title: formData.isStudent
        ? 'Your education details'
        : 'Your profile helps you discover new people',
      subtitle: null,
      component: (
        <StepProfile
          data={formData}
          updateFields={updateFields}
          onFinish={handleFinalSubmit}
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
      onBack={prevStep}
    >
      {current.component}
    </AuthLayout>
  );
}