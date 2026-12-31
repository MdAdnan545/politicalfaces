export default function StepProfile({ data, error, busy, onFinish }) {
  const handleSubmit = (e) => {
    e.preventDefault();
    onFinish();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-4">
      <dl className="space-y-3 text-sm text-gray-700">
        <div><dt className="font-semibold">Email</dt><dd>{data.email}</dd></div>
        <div><dt className="font-semibold">Name</dt><dd>{data.firstName} {data.lastName}</dd></div>
        <div><dt className="font-semibold">Location</dt><dd>{data.city}, {data.country}</dd></div>
      </dl>
      {error && <p className="text-sm text-red-700" role="alert">{error}</p>}

      <button
        type="submit"
        className="w-full py-2.5 mt-2 bg-blue-950 hover:bg-[#004182] !text-white font-semibold rounded-full transition-colors"
        disabled={busy}
      >
        {busy ? "Creating account…" : "Create free account"}
      </button>
    </form>
  );
}