export default function StepName({ data, updateFields, onNext }) {
  const handleSubmit = (e) => {
    e.preventDefault();
    onNext();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">First name</label>
        <input
          type="text"
          required
          value={data.firstName}
          onChange={(e) => updateFields({ firstName: e.target.value })}
          className="w-full px-3 py-2 border border-gray-400 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0a66c2]"
        />
      </div>
      <div>
        <label className="block text-sm font-medium text-gray-700 mb-1">Last name</label>
        <input
          type="text"
          required
          value={data.lastName}
          onChange={(e) => updateFields({ lastName: e.target.value })}
          className="w-full px-3 py-2 border border-gray-400 rounded-md focus:outline-none focus:ring-2 focus:ring-[#0a66c2]"
        />
      </div>
      <button
        type="submit"
        className="w-full py-2.5 mt-2 bg-blue-950 hover:bg-[#004182] !text-white font-semibold rounded-full transition-colors"
    >
        Continue
      </button>
    </form>
  );
}