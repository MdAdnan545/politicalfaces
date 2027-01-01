import { useState } from 'react';

export default function StepCredentials({ data, updateFields, onNext }) {
  const [showPassword, setShowPassword] = useState(false);
  const [error, setError] = useState("");

  const handleSubmit = (e) => {
    e.preventDefault();
    if (data.password !== data.confirmPassword) {
      setError("The passwords do not match.");
      return;
    }
    setError("");
    onNext();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="mb-2 block text-sm font-semibold text-[#455349]">Email address</label>
        <input
          type="email"
          required
          value={data.email}
          onChange={(e) => updateFields({ email: e.target.value })}
          placeholder="name@example.com"
          className="w-full rounded-lg border border-[#dfe5dc] bg-[#fcfcf8] px-4 py-3 text-sm text-[#202b24] outline-none transition placeholder:text-[#a0a69e] focus:border-[#52745a] focus:ring-4 focus:ring-[#264d3a]/10"
        />
      </div>

      <div>
        <label className="mb-2 block text-sm font-semibold text-[#455349]">
          Password (12+ characters)
        </label>
        <div className="relative">
          <input
            type={showPassword ? 'text' : 'password'}
            required
            minLength={12}
            value={data.password}
            onChange={(e) => updateFields({ password: e.target.value })}
            autoComplete="new-password"
            className="w-full rounded-lg border border-[#dfe5dc] bg-[#fcfcf8] px-4 py-3 pr-16 text-sm text-[#202b24] outline-none transition focus:border-[#52745a] focus:ring-4 focus:ring-[#264d3a]/10"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-4 top-1/2 -translate-y-1/2 text-xs font-bold text-[#45664d] hover:text-[#183b2c]"
          >
            {showPassword ? 'Hide' : 'Show'}
          </button>
        </div>
      </div>

      <div>
        <label className="mb-2 block text-sm font-semibold text-[#455349]">
          Confirm password
        </label>
        <input
          type="password"
          required
          minLength={12}
          autoComplete="new-password"
          value={data.confirmPassword}
          onChange={(e) => updateFields({ confirmPassword: e.target.value })}
          className="w-full rounded-lg border border-[#dfe5dc] bg-[#fcfcf8] px-4 py-3 text-sm text-[#202b24] outline-none transition focus:border-[#52745a] focus:ring-4 focus:ring-[#264d3a]/10"
        />
      </div>
      {error && (
        <p className="rounded-lg border border-[#f1d8d2] bg-[#fcf2ef] px-4 py-3 text-sm text-[#a04e44]" role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        className="mt-2 inline-flex w-full items-center justify-center rounded-lg bg-[#264d3a] px-5 py-3.5 text-sm font-bold !text-white transition-colors hover:bg-[#183b2c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#264d3a]"
      >
        Continue to your name
      </button>
    </form>
  );
}