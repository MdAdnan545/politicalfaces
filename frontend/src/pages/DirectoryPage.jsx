import { useMemo, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { ChevronDown, Landmark, MapPin, Search, ShieldCheck } from "lucide-react";
import { regions } from "../data.js";
import usePublicData from "../hooks/usePublicData.js";
import { PostCard, RepresentativeCard, SectionTitle, StatusMessage } from "../components/PublicComponents.jsx";

export default function DirectoryPage() {
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState(params.get("q") || "");
  const [state, setState] = useState(params.get("state") || "");
  const [office, setOffice] = useState("");
  const { items, loading, error } = usePublicData("representatives");
  const posts = usePublicData("posts");
  const filtered = useMemo(
    () =>
      items.filter(
        (person) =>
          (!state || person.state === state) &&
          (!office ||
            person.title.toLowerCase().includes(office.toLowerCase())) &&
          (!query ||
            `${person.name} ${person.title} ${person.party} ${person.state} ${person.district} ${person.constituency}`
              .toLowerCase()
              .includes(query.toLowerCase())),
      ),
    [items, state, office, query],
  );
  const updateState = (value) => {
    setState(value);
    setParams((previous) => {
      const next = new URLSearchParams(previous);
      value ? next.set("state", value) : next.delete("state");
      return next;
    });
  };
  return (
    <main className="mx-auto max-w-[1140px] px-5 pt-[70px] pb-[85px] max-[900px]:px-6 max-[680px]:px-[17px] max-[680px]:pt-[39px] max-[680px]:pb-[57px]">
      <div className="pb-8 pt-[15px] max-[680px]:pt-[6px] max-[680px]:pb-[23px] [&_h1]:my-5 [&_h1]:mb-[11px] [&_h1]:font-[Manrope] [&_h1]:text-[54px] [&_h1]:font-semibold [&_h1]:leading-[1.13] [&_h1]:tracking-[-3.2px] [&_h1]:text-[#24342a] [&_h1_span]:text-[#71836d] [&>p:last-child]:m-0 [&>p:last-child]:max-w-[470px] [&>p:last-child]:text-base [&>p:last-child]:leading-[1.8] [&>p:last-child]:text-[#788078] max-[680px]:[&_h1]:text-[43px] max-[680px]:[&_h1]:tracking-[-2px] max-[680px]:[&>p:last-child]:text-sm">
        <p className="mb-0 flex items-center gap-2 text-[11px] font-bold uppercase tracking-[1.45px] text-[#68776c]">
          <span className="inline-block h-px w-[25px] bg-[#a5834a]" /> THE PUBLIC DIRECTORY
        </p>
        <h1>
          Find the people
          <br />
          who <span>serve you.</span>
        </h1>
        <p>
          Explore public representatives and officials across India's states,
          districts and communities.
        </p>
      </div>
      <div className="grid grid-cols-[1.5fr_1fr_1fr] gap-[10px] rounded-lg bg-[#f1f2eb] p-[11px] max-[680px]:grid-cols-1 max-[680px]:p-2">
        <label className="flex h-11 items-center gap-[9px] rounded-[5px] border border-[#e5e7e0] bg-white px-3 text-[#738071] [&_input]:min-w-0 [&_input]:flex-1 [&_input]:border-0 [&_input]:bg-transparent [&_input]:text-sm [&_input]:text-[#202b24] [&_input]:outline-none [&_input]:placeholder:text-[#a0a69e] max-[680px]:h-[41px]">
          <Search size={18} />
          <input
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Name, office, constituency…"
            aria-label="Search directory"
          />
        </label>
        <label className="relative flex h-11 items-center gap-[9px] rounded-[5px] border border-[#e5e7e0] bg-white px-3 text-[#738071] max-[680px]:h-[41px] [&_select]:min-w-0 [&_select]:flex-1 [&_select]:appearance-none [&_select]:border-0 [&_select]:bg-transparent [&_select]:text-sm [&_select]:text-[#626e64] [&_select]:outline-none [&_svg:last-child]:pointer-events-none">
          <MapPin size={16} />
          <select
            value={state}
            onChange={(event) => updateState(event.target.value)}
            aria-label="Filter by state"
          >
            <option value="">All states & UTs</option>
            {regions.map((region) => (
              <option value={region.name} key={region.name}>
                {region.name}
              </option>
            ))}
          </select>
          <ChevronDown size={15} />
        </label>
        <label className="relative flex h-11 items-center gap-[9px] rounded-[5px] border border-[#e5e7e0] bg-white px-3 text-[#738071] max-[680px]:h-[41px] [&_select]:min-w-0 [&_select]:flex-1 [&_select]:appearance-none [&_select]:border-0 [&_select]:bg-transparent [&_select]:text-sm [&_select]:text-[#626e64] [&_select]:outline-none [&_svg:last-child]:pointer-events-none">
          <Landmark size={16} />
          <select
            value={office}
            onChange={(event) => setOffice(event.target.value)}
            aria-label="Filter by office"
          >
            <option value="">Every public office</option>
            <option>Member</option>
            <option>Municipal</option>
            <option>Ward</option>
            <option>Officer</option>
          </select>
          <ChevronDown size={15} />
        </label>
      </div>
      <div className="flex items-center justify-between py-5 pb-[13px] text-xs text-[#828a80]">
        <span>
          {loading
            ? "Loading directory…"
            : `${filtered.length} public profiles`}
        </span>
        <span>
          Public profiles submitted by representatives{" "}
          <ShieldCheck size={14} />
        </span>
      </div>
      {loading || error ? (
        <StatusMessage loading={loading} error={error} />
      ) : filtered.length ? (
        <div className="grid grid-cols-3 gap-[14px] [grid-row-gap:12px] max-[900px]:grid-cols-2 max-[680px]:grid-cols-1 max-[680px]:gap-[10px]">
          {filtered.map((person) => (
            <RepresentativeCard key={person.id} person={person} />
          ))}
        </div>
      ) : (
        <div className="flex min-h-[240px] flex-col items-center justify-center rounded-lg border border-dashed border-[#d8ddd5] text-center text-[#849083] [&_h3]:mt-3 [&_h3]:mb-1 [&_h3]:font-[Manrope] [&_h3]:text-lg [&_h3]:font-bold [&_h3]:text-[#334439] [&_p]:mb-[15px] [&_p]:mt-0 [&_p]:text-sm">
          <Search size={30} />
          <h3>No matching profiles yet</h3>
          <p>Try a different search or explore another state or territory.</p>
          <button
            className="inline-flex cursor-pointer items-center justify-center gap-[9px] rounded-md border border-[#d9ded6] bg-transparent px-[18px] py-[13px] text-xs font-bold text-[#264d3a] hover:bg-[#eff1ea]"
            onClick={() => {
              setQuery("");
              setOffice("");
              updateState("");
            }}
          >
            Clear filters
          </button>
        </div>
      )}
      <div className="mt-[25px] flex items-center gap-[9px] rounded-[5px] bg-[#f0f2eb] p-[14px] text-xs text-[#6e796f]">
        <ShieldCheck size={18} />
        <span>
          Political profiles appear in the public directory after they are submitted.
        </span>
      </div>
      <section className="mx-auto max-w-[1140px] px-5 pt-16 pb-[69px] max-[900px]:px-[22px] max-[680px]:px-[17px] max-[680px]:pt-10" id="updates">
        <SectionTitle
          eyebrow="Latest activity"
          title="Work happening in communities"
          action="Back to home"
          to="/"
        />
        {posts.loading || posts.error ? (
          <StatusMessage loading={posts.loading} error={posts.error} />
        ) : posts.items.length ? (
          <div className="grid grid-cols-3 items-start gap-[14px] max-[900px]:grid-cols-2 max-[680px]:grid-cols-1 max-[680px]:gap-[10px]">
            {posts.items.slice(0, 3).map((post, index) => (
              <PostCard key={post.id} post={post} index={index} />
            ))}
          </div>
        ) : (
          <p className="py-5 text-sm text-[#818980]">No community updates yet.</p>
        )}
      </section>
    </main>
  );
}
