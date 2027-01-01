export default function StatusMessage({
  error,
  loading,
  empty = "Nothing to show here yet.",
}) {
  if (loading)
    return (
      <p className="py-5 text-sm text-[#818980]">
        <span className="mr-2 inline-block h-[7px] w-[7px] animate-pulse rounded-full bg-[#79957c]" /> Loading public information…
      </p>
    );
  if (error) return <p className="py-5 text-sm text-[#a04e44]">{error}</p>;
  return <p className="py-5 text-sm text-[#818980]">{empty}</p>;
}
