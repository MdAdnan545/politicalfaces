export default function StepName({ data, updateFields, onNext }) {
  const handleSubmit = (e) => {
    e.preventDefault();
    onNext();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div>
        <label className="mb-2 block text-sm font-semibold text-[#455349]">First name</label>
        <input
          type="text"
          required
          value={data.firstName}
          onChange={(e) => updateFields({ firstName: e.target.value })}
          className="w-full rounded-lg border border-[#dfe5dc] bg-[#fcfcf8] px-4 py-3 text-sm text-[#202b24] outline-none transition focus:border-[#52745a] focus:ring-4 focus:ring-[#264d3a]/10"
        />
      </div>
      <div>
        <label className="mb-2 block text-sm font-semibold text-[#455349]">Last name</label>
        <input
          type="text"
          required
          value={data.lastName}
          onChange={(e) => updateFields({ lastName: e.target.value })}
          className="w-full rounded-lg border border-[#dfe5dc] bg-[#fcfcf8] px-4 py-3 text-sm text-[#202b24] outline-none transition focus:border-[#52745a] focus:ring-4 focus:ring-[#264d3a]/10"
        />
      </div>
      <button
        type="submit"
        className="mt-2 inline-flex w-full items-center justify-center rounded-lg bg-[#264d3a] px-5 py-3.5 text-sm font-bold !text-white transition-colors hover:bg-[#183b2c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#264d3a]"
      >
        Continue to your location
      </button>
    </form>
  );
}