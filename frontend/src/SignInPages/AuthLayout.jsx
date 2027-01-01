import { ArrowLeft, ArrowRight, Landmark } from "lucide-react";
import { Link } from "react-router-dom";

const steps = [
  "Account",
  "Your name",
  "Location",
  "Review",
];

export default function AuthLayout({ title, subtitle, children, step, totalSteps, onBack }) {
  const progress = (step / totalSteps) * 100;

  return (
    <div className="min-h-screen bg-[#f8f8f3] text-[#202b24]">
      <header className="border-b border-[#e4e6df] bg-[#f8f8f3]/95">
        <div className="mx-auto flex h-[76px] max-w-[1220px] items-center justify-between px-5 sm:px-8 lg:px-10">
          <Link to="/" className="flex items-center gap-3" aria-label="The Political Face home">
            <span className="grid h-10 w-10 place-items-center rounded-xl bg-[#264d3a] text-white">
              <Landmark size={21} strokeWidth={2.2} />
            </span>
            <span className="font-[Manrope] text-sm font-extrabold lowercase leading-tight tracking-[-0.45px]">
              the political face
              <span className="mt-1 block font-sans text-[9px] font-bold uppercase tracking-[1.15px] text-[#879087]">
                public service, made visible
              </span>
            </span>
          </Link>
          {step > 1 ? (
            <button
              type="button"
              onClick={onBack}
              className="inline-flex items-center gap-2 rounded-md px-3 py-2 text-sm font-semibold text-[#657267] transition hover:bg-[#eff1ea] hover:text-[#264d3a] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#264d3a]"
            >
              <ArrowLeft size={16} />
              Back
            </button>
          ) : (
            <Link
              to="/login"
              className="text-sm font-semibold text-[#264d3a] transition hover:text-[#183b2c]"
            >
              Sign in
            </Link>
          )}
        </div>
      </header>

      <main className="mx-auto grid min-h-[calc(100vh-76px)] w-full max-w-[1220px] items-center gap-8 px-5 py-8 sm:px-8 lg:grid-cols-[minmax(0,0.9fr)_minmax(440px,1fr)] lg:gap-14 lg:px-10 lg:py-12">
        <section className="hidden overflow-hidden rounded-2xl bg-[#264d3a] p-10 text-white shadow-[0_24px_70px_-38px_rgba(24,59,44,0.55)] lg:flex lg:min-h-[590px] lg:flex-col lg:justify-between xl:p-12">
          <div>
            <p className="mb-5 inline-flex items-center gap-2 text-xs font-bold uppercase tracking-[1.8px] text-[#d3dfd1]">
              <span className="h-px w-7 bg-[#c18c45]" />
              Your voice belongs here
            </p>
            <h1 className="max-w-md font-[Manrope] text-4xl font-semibold leading-[1.16] tracking-[-1.8px] xl:text-[46px]">
              Make public service more visible.
            </h1>
            <p className="mt-5 max-w-sm text-base leading-7 text-[#d1dacf]">
              Create a free account to explore representatives, follow local updates, and build a profile when you are ready.
            </p>
          </div>

          <div className="rounded-xl border border-white/15 bg-white/[0.07] p-5">
            <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#c8d5c7]">
              A clearer connection to public service
            </p>
            <div className="mt-5 grid grid-cols-3 gap-3">
              {[
                ["01", "Discover"],
                ["02", "Connect"],
                ["03", "Participate"],
              ].map(([number, label]) => (
                <div key={number} className="border-l border-white/20 pl-3">
                  <span className="block text-xs font-semibold text-[#d5b67e]">{number}</span>
                  <span className="mt-1 block text-sm font-semibold text-white">{label}</span>
                </div>
              ))}
            </div>
          </div>
        </section>

        <section className="mx-auto w-full max-w-[560px] rounded-2xl border border-[#e5e8e0] bg-white p-6 shadow-[0_20px_60px_-42px_rgba(32,43,36,0.35)] sm:p-9 lg:mx-0 lg:p-10">
          <div className="mb-8">
            <div className="mb-5 flex items-center justify-between gap-4">
              <p className="text-xs font-bold uppercase tracking-[1.5px] text-[#68776c]">
                Create your account
              </p>
              <p className="text-xs font-semibold text-[#788078]">
                Step {step} of {totalSteps}
              </p>
            </div>
            <div
              className="h-1.5 overflow-hidden rounded-full bg-[#edf0e9]"
              role="progressbar"
              aria-label="Registration progress"
              aria-valuemin={1}
              aria-valuemax={totalSteps}
              aria-valuenow={step}
            >
              <div
                className="h-full rounded-full bg-[#264d3a] transition-[width] duration-300"
                style={{ width: `${progress}%` }}
              />
            </div>
            <div className="mt-3 grid grid-cols-4 gap-1">
              {steps.map((label, index) => (
                <span
                  key={label}
                  className={`text-center text-[10px] font-semibold sm:text-xs ${
                    index < step ? "text-[#45664d]" : "text-[#a2aaa0]"
                  }`}
                >
                  {label}
                </span>
              ))}
            </div>
          </div>

          <h2 className="font-[Manrope] text-2xl font-semibold leading-tight tracking-[-0.8px] text-[#24342a] sm:text-[30px]">
            {title}
          </h2>
          {subtitle && (
            <p className="mt-2 text-sm leading-6 text-[#737b73] sm:text-base">
              {subtitle}
            </p>
          )}
          <div className="mt-7">{children}</div>
          <p className="mt-8 flex items-center justify-center gap-2 border-t border-[#edf0e9] pt-5 text-xs text-[#7b857b]">
            Your information stays protected
            <ArrowRight size={14} className="text-[#829181]" />
          </p>
        </section>
      </main>
    </div>
  );
}
