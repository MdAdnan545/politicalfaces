import { Link, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, Award, MapPin, ShieldCheck } from "lucide-react";
import { accuracyDeclaration, workCategories } from "../data.js";
import usePublicData from "../hooks/usePublicData.js";
import { Avatar, dateLabel, getInitials, PostCard, SectionTitle, StatusMessage } from "../components/PublicComponents.jsx";

export default function ProfilePage() {
  const { id } = useParams();
  const { items, loading, error } = usePublicData("representatives");
  const person = items.find((entry) => entry.id === id);
  const posts = usePublicData("posts");
  const personPosts = posts.items.filter(
    (post) => post.representativeId === id,
  );
  if (loading)
    return (
      <main className="mx-auto max-w-[1140px] px-5 pt-[70px] pb-[85px] max-[680px]:px-[17px] max-[680px]:pt-[39px] max-[680px]:pb-[57px]">
        <StatusMessage loading />
      </main>
    );
  if (error)
    return (
      <main className="mx-auto max-w-[1140px] px-5 pt-[70px] pb-[85px] max-[680px]:px-[17px] max-[680px]:pt-[39px] max-[680px]:pb-[57px]">
        <StatusMessage error={error} />
      </main>
    );
  if (!person)
    return (
      <main className="flex min-h-[60vh] flex-col items-center justify-center gap-3 px-5 text-center text-[#718271] [&_h1]:m-0 [&_h1]:font-[Manrope] [&_h1]:text-[34px] [&_h1]:font-bold [&_h1]:text-[#304235] [&_p]:m-0 [&_p]:mb-[7px] [&_p]:text-sm [&_p]:text-[#848d84]">
        <Landmark size={32} />
        <h1>Profile not found</h1>
        <p>This profile may not have been published yet.</p>
        <Link className="inline-flex cursor-pointer items-center justify-center gap-[9px] rounded-md bg-forest px-[18px] py-[13px] text-xs font-bold text-white hover:bg-forest-dark" to="/directory">
          Browse directory <ArrowRight size={16} />
        </Link>
      </main>
    );
  const complaintsRaised = person.complaintsRaised ?? 0;
  const complaintsAddressed = person.complaintsAddressed ?? 0;
  const addressedPercent = complaintsRaised
    ? Math.min(100, Math.round((complaintsAddressed / complaintsRaised) * 100))
    : 0;
  return (
    <main className="pb-[30px]">
      <div className="relative h-[260px] overflow-hidden bg-[#e6ece2] px-[max(calc((100vw_-_1120px)/2),40px)] pt-10 before:absolute before:inset-0 before:bg-[linear-gradient(#ffffff32_1px,transparent_1px),linear-gradient(90deg,#ffffff32_1px,transparent_1px)] before:bg-[size:45px_45px] max-[680px]:h-[194px] max-[680px]:px-5">
        <div className="absolute top-[-180px] right-[12%] h-[440px] w-[440px] rounded-full border border-[#94ad96]/25 shadow-[0_0_0_30px_#ffffff19,0_0_0_62px_#ffffff17,0_0_0_100px_#ffffff10]" />
        <Link to="/directory" className="relative z-[1] flex items-center gap-[6px] text-[13px] font-semibold text-[#567058]">
          <ArrowLeft size={16} /> Back to directory
        </Link>
        <span className="absolute right-[max(calc((100vw_-_1120px)/2),40px)] bottom-[30px] text-right font-[Manrope] text-[34px] font-extrabold leading-[.95] tracking-[-1px] text-[#b2c0ad] max-[680px]:right-5 max-[680px]:bottom-5 max-[680px]:text-[25px]">
          PUBLIC SERVICE
          <br />
          IN FOCUS
        </span>
      </div>
      <section className="relative mx-auto -mt-[58px] max-w-[1120px] px-5 max-[680px]:mx-3 max-[680px]:mt-[-42px] max-[680px]:px-[10px]">
        <div className="flex items-end gap-[26px] border-b border-[#e5e8e0] pb-[26px] max-[680px]:grid max-[680px]:grid-cols-[60px_1fr] max-[680px]:gap-[11px] max-[680px]:pb-[18px]">
          <Avatar
            initials={person.initials || getInitials(person.name)}
            color={avatarColors[person.id.length % avatarColors.length]}
            size="large"
            photoUrl={person.photoUrl}
            partyLogoUrl={person.partyLogoUrl}
            partyName={person.party}
          />
          <div className="flex-1 pb-1 max-[680px]:min-w-0">
            <div className="mb-[9px] flex gap-[7px] max-[680px]:mb-[5px]">
              <span className="flex items-center gap-1 rounded-full bg-[#f1f0e9] px-[10px] py-[6px] text-[11px] font-bold text-[#7c765e] max-[680px]:px-[6px] max-[680px]:py-1 max-[680px]:text-[9px]">{person.status}</span>
            </div>
            <h1 className="mb-[5px] mt-0 font-[Manrope] text-4xl font-bold tracking-[-1px] text-[#27382c] max-[680px]:text-2xl">{person.name}</h1>
            <p className="mb-[7px] mt-0 text-[15px] text-[#6e786f] max-[680px]:text-xs">
              {person.title} <span className="px-1 text-[#b4bab1]">·</span> {person.party}
            </p>
            <div className="flex items-center gap-[5px] text-[13px] text-[#8a9289] max-[680px]:text-[11px]">
              <MapPin size={15} /> {person.constituency}, {person.district},{" "}
              {person.state}
            </div>
          </div>
        </div>
        <div className="grid grid-cols-[minmax(0,1fr)_280px] gap-[50px] pt-9 max-[900px]:gap-7 max-[760px]:grid-cols-1 max-[760px]:gap-[18px] max-[760px]:pt-6">
          <div>
            <section className="mb-[25px] rounded-[7px] border border-[#e5e8e0] bg-[#fcfcf8] p-4" aria-label="Public service snapshot">
              <div className="flex items-start justify-between text-[#68866d]">
                <div>
                  <p className="mb-[5px] text-[11px] font-bold uppercase tracking-[1.45px] text-[#68776c]">PUBLIC SERVICE SNAPSHOT</p>
                  <small className="text-[8px] text-[#8a9289]">Figures and recognitions are self-reported.</small>
                </div>
                <ShieldCheck size={18} />
              </div>
              <div className="my-[15px] mb-[13px] grid grid-cols-3">
                <div className="flex flex-col gap-1 border-l border-[#e7e9e3] px-3 first:border-l-0 first:pl-0">
                  <strong className="font-[Manrope] text-[22px] font-bold text-[#293a2e]">{person.citizenPoints ?? 0}</strong>
                  <span className="text-[8px] text-[#7a847a]">Service points</span>
                </div>
                <div className="flex flex-col gap-1 border-l border-[#e7e9e3] px-3 first:border-l-0 first:pl-0">
                  <strong className="font-[Manrope] text-[22px] font-bold text-[#293a2e]">{person.complaintsRaised ?? 0}</strong>
                  <span className="text-[8px] text-[#7a847a]">Concerns raised</span>
                </div>
                <div className="flex flex-col gap-1 border-l border-[#e7e9e3] px-3 first:border-l-0 first:pl-0">
                  <strong className="font-[Manrope] text-[22px] font-bold text-[#293a2e]">{person.complaintsAddressed ?? 0}</strong>
                  <span className="text-[8px] text-[#7a847a]">Concerns addressed</span>
                </div>
              </div>
              <div className="grid grid-cols-[1fr_auto] items-center gap-[7px] text-[8px] text-[#7a847a]">
                <span>Addressed</span>
                <strong className="text-[9px] text-[#4e7656]">{addressedPercent}%</strong>
                <div
                  className="col-span-2 h-[5px] overflow-hidden rounded-full bg-[#e9ede6]"
                  role="img"
                  aria-label={`${addressedPercent}% of reported concerns addressed`}
                >
                  <span className="block h-full rounded-[inherit] bg-[#698c6c]" style={{ width: `${addressedPercent}%` }} />
                </div>
              </div>
            </section>
            {person.badges?.length > 0 && (
              <section className="mb-[18px] mt-6">
                <p className="mb-[9px] text-[11px] font-bold uppercase tracking-[1.45px] text-[#68776c]">ACHIEVEMENTS & BADGES</p>
                <div className="grid grid-cols-2 gap-2">
                  {person.badges.map((badge) => (
                    <div className="flex min-h-[84px] flex-col items-center justify-center gap-2 rounded-md bg-[#f1f2ed] p-[11px] text-center text-[#596c59]" key={badge}>
                      <span className="grid h-[34px] w-[34px] place-items-center rounded-full bg-[#e2e8de] text-[#628164]">
                        <Award size={18} />
                      </span>
                      <strong className="text-[8px] leading-[1.45]">{badge}</strong>
                    </div>
                  ))}
                </div>
              </section>
            )}
            <p className="mb-[9px] text-[11px] font-bold uppercase tracking-[1.45px] text-[#68776c]">ABOUT</p>
            <p className="mb-6 mt-0 max-w-[600px] text-base leading-[1.75] text-[#667167]">{person.bio}</p>
            <div className="mb-[18px]">
              <p className="mb-[9px] text-[11px] font-bold uppercase tracking-[1.45px] text-[#68776c]">PREVIOUS EXPERIENCE</p>
              {person.previousRoles.map((role) => (
                <span className="mr-1.5 mb-[5px] inline-flex rounded bg-[#eff1eb] px-3 py-[9px] text-[13px] text-[#617061]" key={role}>
                  {role}
                </span>
              ))}
            </div>
            <div className="mb-[18px]">
              <p className="mb-[9px] text-[11px] font-bold uppercase tracking-[1.45px] text-[#68776c]">EDUCATION & BACKGROUND</p>
              {person.education.map((item) => (
                <span className="mr-1.5 mb-[5px] inline-flex rounded bg-[#eff1eb] px-3 py-[9px] text-[13px] text-[#617061]" key={item}>
                  {item}
                </span>
              ))}
            </div>
            <div className="mt-[22px] flex items-start gap-[10px] rounded-md border border-[#e6e9e2] p-4 text-[#718171]">
              <ShieldCheck size={19} />
              <p className="m-0 text-xs leading-[1.7]">“{accuracyDeclaration}”</p>
            </div>
          </div>
          <aside className="grid grid-cols-2 gap-3 max-[760px]:gap-2">
            <div className="rounded-md border border-[#e5e8e0] p-5 max-[680px]:p-3">
              <span className="mb-[13px] grid h-[34px] w-[34px] place-items-center rounded-full bg-[#edf1e9] text-[#658067]">
                <MapPin size={19} />
              </span>
              <p className="mb-[5px] text-[10px] font-bold uppercase tracking-[1.45px] text-[#68776c]">SERVING</p>
              <strong className="block font-[Manrope] text-base font-bold">{person.constituency}</strong>
              <span className="mt-1 block text-xs text-[#7f887f]">
                {person.district}, {person.state}
              </span>
              <div className="my-[13px] mb-[10px] h-px bg-[#eaebe6]" />
              <span className="text-[11px] text-[#838b83]">
                Profile updated {dateLabel(person.updatedAt)}
              </span>
            </div>
          </aside>
        </div>
        <div className="mt-6 flex items-start gap-[9px] rounded-[5px] border border-[#e4e8df] bg-[#f1f3ed] p-[18px] text-[#6b796b] max-[680px]:p-[14px]">
          <ShieldCheck size={18} />
          <p className="m-0 text-xs leading-[1.7]">
            Submitted information and media remain the responsibility of the
            representative. “{accuracyDeclaration}”
          </p>
        </div>
      </section>
      <section className="mx-auto max-w-[1140px] px-5 pt-[54px] pb-[69px] max-[900px]:px-[22px] max-[680px]:px-[17px] max-[680px]:pt-[34px]">
        <SectionTitle
          eyebrow="ON THE GROUND"
          title="Public work and community updates"
          action="Explore all profiles"
        />
        <div className="mb-[18px] mt-[-8px] flex flex-wrap gap-[6px] max-[680px]:mt-0" aria-label="Public work categories">
          {workCategories.map((category) => (
            <span className="rounded-full border border-[#e1e6de] bg-[#fcfcf8] px-[9px] py-[6px] text-[8px] text-[#637263]" key={category}>{category}</span>
          ))}
        </div>
        <div className="grid grid-cols-3 items-start gap-[14px] max-[900px]:grid-cols-2 max-[680px]:grid-cols-1 max-[680px]:gap-[10px]">
          {personPosts.length ? (
            personPosts.map((post, index) => (
              <PostCard key={post.id} post={post} index={index} />
            ))
          ) : (
            <p className="py-5 text-sm text-[#818980]">
              No public updates have been shared yet.
            </p>
          )}
        </div>
      </section>
    </main>
  );
}
