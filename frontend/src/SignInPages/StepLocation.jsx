export default function StepLocation({ data, updateFields, onNext }) {
  const handleSubmit = (e) => {
    e.preventDefault();
    onNext();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Country / Region</label>
        <input
          type="text"
          required
          value={data.country}
          onChange={(e) => updateFields({ country: e.target.value })}
          className="w-full px-3 py-2 border border-gray-400 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0a66c2]"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">City / District</label>
        <input
          type="text"
          required
          value={data.city}
          onChange={(e) => updateFields({ city: e.target.value })}
          placeholder="e.g. Bengaluru, Karnataka"
          className="w-full px-3 py-2 border border-gray-400 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0a66c2]"
        />
      </div>
      <button
        type="submit"
          className="w-full py-2.5 mt-2 bg-blue-950 hover:bg-[#004182] !text-white font-semibold rounded-full transition-colors"      >
        Next
      </button>
    </form>
  );
}