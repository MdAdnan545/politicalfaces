import { LocateFixed, MapPin } from "lucide-react";

export default function StepLocation({
  data,
  updateFields,
  onLocate,
  locating,
  locationError,
  resolvedLocation,
  onNext,
}) {
  const handleSubmit = (e) => {
    e.preventDefault();
    onNext();
  };

  return (
    <form onSubmit={handleSubmit} className="space-y-5">
      <div className="rounded-xl border border-[#e5e8e0] bg-[#f7f8f3] p-4">
        <p className="mb-3 text-sm leading-6 text-[#737b73]">
          Allow location access to match your location to an imported ward boundary. Your exact coordinates are used for matching and are not shown on your profile.
        </p>
        <button
          type="button"
          onClick={onLocate}
          disabled={locating}
          className="inline-flex w-full items-center justify-center gap-2 rounded-lg border border-[#cbd8cc] bg-white px-4 py-3 text-sm font-bold text-[#264d3a] transition hover:bg-[#eff3ed] disabled:cursor-wait disabled:opacity-60"
        >
          <LocateFixed size={17} />
          {locating ? "Finding your location…" : resolvedLocation ? "Refresh current location" : "Use my current location"}
        </button>
        {locationError && (
          <p className="mb-0 mt-3 text-sm text-[#a04e44]" role="alert">{locationError}</p>
        )}
        {resolvedLocation && (
          <div className="mt-4 flex items-start gap-2 rounded-lg border border-[#dce7dc] bg-white p-3 text-sm text-[#506253]" role="status">
            <MapPin size={17} className="mt-0.5 shrink-0 text-[#45664d]" />
            <span>
              <strong className="block text-[#344439]">Location matched</strong>
              {[
                resolvedLocation.ward?.name,
                resolvedLocation.municipality?.name,
                resolvedLocation.district?.name,
                resolvedLocation.state?.name,
              ].filter(Boolean).join(", ") || "No imported administrative boundary covers this point yet."}
            </span>
          </div>
        )}
      </div>
      <div>
        <label className="mb-2 block text-sm font-semibold text-[#455349]">Country / region</label>
        <input
          type="text"
          required
          value={data.country}
          onChange={(e) => updateFields({ country: e.target.value })}
          className="w-full rounded-lg border border-[#dfe5dc] bg-[#fcfcf8] px-4 py-3 text-sm text-[#202b24] outline-none transition focus:border-[#52745a] focus:ring-4 focus:ring-[#264d3a]/10"
        />
      </div>
      <div>
        <label className="mb-2 block text-sm font-semibold text-[#455349]">City / district</label>
        <input
          type="text"
          required
          value={data.city}
          onChange={(e) => updateFields({ city: e.target.value })}
          placeholder="e.g. Bengaluru, Karnataka"
          className="w-full rounded-lg border border-[#dfe5dc] bg-[#fcfcf8] px-4 py-3 text-sm text-[#202b24] outline-none transition focus:border-[#52745a] focus:ring-4 focus:ring-[#264d3a]/10"
        />
      </div>
      <button
        type="submit"
        className="mt-2 inline-flex w-full items-center justify-center rounded-lg bg-[#264d3a] px-5 py-3.5 text-sm font-bold !text-white transition-colors hover:bg-[#183b2c] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#264d3a]"
      >
        Continue to review
      </button>
    </form>
  );
}