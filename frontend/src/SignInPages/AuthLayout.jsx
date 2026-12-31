// src/features/onboarding/components/AuthLayout.jsx
export default function AuthLayout({ title, subtitle, children, step, totalSteps, onBack }) {
  const progress = (step / totalSteps) * 100;

  return (
    <div className="min-h-screen bg-[#f3f2ef] flex flex-col items-center justify-center px-4 py-8 font-sans">
      {/* Minimal Header */}
      <div className="w-full max-w-[400px] mb-6 flex items-center justify-between">
        <span className="text-2xl font-bold tracking-tight text-[#0a66c2]">
          The Politicalface<span className="text-gray-800">.</span>
        </span>
        {step > 1 && (
          <button
            type="button"
            onClick={onBack}
            className="text-sm font-medium text-gray-600 hover:text-gray-900"
          >
            ← Back
          </button>
        )}
      </div>

      {/* Centered Card */}
      <div className="w-full max-w-[400px] bg-white rounded-xl shadow-sm border border-gray-200 overflow-hidden">
        {/* Subtle Progress Bar */}
        <div className="h-1 w-full bg-gray-100">
          <div
            className="h-full bg-[#0a66c2] transition-all duration-300"
            style={{ width: `${progress}%` }}
          />
        </div>

        <div className="p-6 sm:p-8">
          <h1 className="text-2xl font-semibold text-gray-900 leading-tight">{title}</h1>
          {subtitle && <p className="mt-1.5 text-sm text-gray-600">{subtitle}</p>}
          <div className="mt-6">{children}</div>
        </div>
      </div>
    </div>
  );
}