export default function StepProfile({ data, resolvedLocation, error, busy, onFinish }) {
  const handleSubmit = (e) => {
    e.preventDefault();
    onFinish();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <dl className="divide-y divide-[#e7e9e3] rounded-xl border border-[#e5e8e0] bg-[#fcfcf8] px-4">
        <div className="grid grid-cols-[90px_1fr] gap-3 py-4 text-sm">
          <dt className="font-semibold text-[#7b857b]">Email</dt>
          <dd className="break-all text-[#344439]">{data.email}</dd>
        </div>
        <div className="grid grid-cols-[90px_1fr] gap-3 py-4 text-sm">
          <dt className="font-semibold text-[#7b857b]">Name</dt>
          <dd className="text-[#344439]">{data.firstName} {data.lastName}</dd>
        </div>
        <div className="grid grid-cols-[90px_1fr] gap-3 py-4 text-sm">
          <dt className="font-semibold text-[#7b857b]">Location</dt>
          <dd className="text-[#344439]">{data.city}, {data.country}</dd>
        </div>
        {resolvedLocation?.ward?.name && (
          <div className="grid grid-cols-[90px_1fr] gap-3 py-4 text-sm">
            <dt className="font-semibold text-[#7b857b]">Ward</dt>
            <dd className="text-[#344439]">{resolvedLocation.ward.name}</dd>
          </div>
        )}
      </dl>
      {error && (
        <p className="rounded-lg border border-[#f1d8d2] bg-[#fcf2ef] px-4 py-3 text-sm text-[#a04e44]" role="alert">
          {error}
        </p>
      )}

      <button
        type="submit"
        className="mt-2 inline-flex w-full items-center justify-center rounded-lg bg-[#264d3a] px-5 py-3.5 text-sm font-bold !text-white transition-colors hover:bg-[#183b2c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#264d3a] disabled:cursor-wait disabled:opacity-60"
        disabled={busy}
      >
        {busy ? "Creating account…" : "Create free account"}
      </button>
    </form>
  );
}