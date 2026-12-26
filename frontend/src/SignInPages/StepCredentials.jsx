import { useState } from 'react';

export default function StepCredentials({ data, updateFields, onNext }) {
  const [showPassword, setShowPassword] = useState(false);

  const handleSubmit = (e) => {
    e.preventDefault();
    onNext();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Email</label>
        <input
          type="email"
          required
          value={data.email}
          onChange={(e) => updateFields({ email: e.target.value })}
          placeholder="name@example.com"
          className="w-full px-3 py-2 border border-gray-400 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0a66c2] focus:border-transparent"
        />
      </div>

      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">
          Password (6+ characters)
        </label>
        <div className="relative">
          <input
            type={showPassword ? 'text' : 'password'}
            required
            minLength={6}
            value={data.password}
            onChange={(e) => updateFields({ password: e.target.value })}
            className="w-full px-3 py-2 pr-14 border border-gray-400 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0a66c2] focus:border-transparent"
          />
          <button
            type="button"
            onClick={() => setShowPassword(!showPassword)}
            className="absolute right-3 top-1/2 -translate-y-1/2 text-sm font-semibold text-[#0a66c2] hover:underline"
          >
            {showPassword ? 'Hide' : 'Show'}
          </button>
        </div>
      </div>

      <button
        type="submit"
        className="w-full py-2.5 mt-2 bg-[#0a66c2] hover:bg-[#004182] text-white font-semibold rounded-full transition-colors"
      >
        Agree & Join
      </button>
    </form>
  );
}