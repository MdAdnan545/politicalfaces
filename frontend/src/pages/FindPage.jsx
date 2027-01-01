import { useEffect, useState } from "react";
import { Link, useNavigate, useParams } from "react-router-dom";
import { ArrowLeft, ArrowRight, ArrowUpRight, Check, CircleHelp, Landmark, MapPin, ShieldCheck, X } from "lucide-react";
import { regions, unavailableMessage } from "../data.js";
import usePublicData from "../hooks/usePublicData.js";
import { Avatar, getInitials, StatusMessage } from "../components/PublicComponents.jsx";
import IndiaMapWithLabels from "../components/IndiaMapWithLabels.jsx";
import BoundaryMap from "../BoundaryMap.jsx";
import { NotFound } from "./NotFound.jsx";

const API = import.meta.env.VITE_API_BASE_URL || "";

export default function FindPage() {
  const navigate = useNavigate();
  const { name: routeStateName } = useParams();
  const [selectedState, setSelectedState] = useState("");
  const [selectedStateCode, setSelectedStateCode] = useState("");
  const [selectedAreas, setSelectedAreas] = useState([]);
  const [stateBoundaries, setStateBoundaries] = useState({
    type: "FeatureCollection",
    features: [],
  });
  const [childBoundaries, setChildBoundaries] = useState({
    type: "FeatureCollection",
    features: [],
  });
  const [boundaryError, setBoundaryError] = useState("");
  const [popup, setPopup] = useState(false);
  const representatives = usePublicData("representatives");
  useEffect(() => {
    if (!routeStateName) return;
    const region = regions.find(
      (item) => item.name.toLowerCase() === routeStateName.toLowerCase(),
    );
    if (!region) return;
    const boundaryCode = stateBoundaries.features.find(
      (feature) => feature.properties.name === region.name,
    )?.properties.code;
    if (selectedState !== region.name || (!selectedStateCode && boundaryCode)) {
      chooseRegion({ ...region, code: boundaryCode });
    }
  }, [routeStateName, selectedState, selectedStateCode, stateBoundaries]);
  useEffect(() => {
    const controller = new AbortController();
    fetch(`${API}/api/public/boundaries?level=STATE`, {
      signal: controller.signal,
    })
      .then((response) => {
        if (!response.ok) throw new Error("Boundary data is unavailable.");
        return response.json();
      })
      .then(setStateBoundaries)
      .catch((error) => {
        if (error.name !== "AbortError")
          setBoundaryError(
            "Administrative boundary data has not been imported yet.",
          );
      });
    return () => controller.abort();
  }, []);
  const parentCode =
    selectedAreas[selectedAreas.length - 1]?.code || selectedStateCode;
  useEffect(() => {
    if (!selectedStateCode) {
      setChildBoundaries({ type: "FeatureCollection", features: [] });
      return undefined;
    }
    const controller = new AbortController();
    fetch(
      `${API}/api/public/boundaries?parentCode=${encodeURIComponent(parentCode)}`,
      { signal: controller.signal },
    )
      .then((response) => {
        if (!response.ok) throw new Error("Boundary data is unavailable.");
        return response.json();
      })
      .then(setChildBoundaries)
      .catch((error) => {
        if (error.name !== "AbortError")
          setBoundaryError(
            "Boundary data has not been imported for this area yet.",
          );
      });
    return () => controller.abort();
  }, [parentCode, selectedStateCode]);
  const stateMembers = representatives.items.filter(
    (person) => person.state === selectedState,
  );
  const currentFeatures = selectedState
    ? childBoundaries.features
    : stateBoundaries.features;
  const mapData = selectedState ? childBoundaries : stateBoundaries;
  const lastArea = selectedAreas[selectedAreas.length - 1];
  const selectedAreaNames = selectedAreas.map((area) =>
    area.name.toLowerCase(),
  );
  const districtMembers = stateMembers.filter((person) => {
    const personAreas = [
      person.district,
      person.constituency,
      person.municipality,
      person.ward,
    ]
      .filter(Boolean)
      .map((value) => value.toLowerCase());
    return selectedAreaNames.every((areaName) =>
      personAreas.includes(areaName),
    );
  });
  function chooseRegion(region) {
    setSelectedState(region.name);
    setSelectedStateCode(
      region.code ||
        stateBoundaries.features.find(
          (feature) => feature.properties.name === region.name,
        )?.properties.code ||
        "",
    );
    setSelectedAreas([]);
  }
  function clearRegion() {
    setSelectedState("");
    setSelectedStateCode("");
    setSelectedAreas([]);
    if (routeStateName) navigate("/find");
  }
  function chooseArea(area) {
    setSelectedAreas((current) => [...current, area]);
  }
  function goToArea(index) {
    setSelectedAreas((current) => current.slice(0, index));
  }
  const childrenLevel = currentFeatures[0]?.properties.level || "";
  if (
    routeStateName &&
    !regions.some(
      (region) => region.name.toLowerCase() === routeStateName.toLowerCase(),
    )
  )
    return <NotFound />;
  return (
    <main className="mx-auto max-w-[1140px] px-5 pt-[55px] pb-[85px] max-[900px]:px-6 max-[680px]:px-[17px] max-[680px]:pt-[30px] max-[680px]:pb-[57px]">
      <div className="pb-[31px] pt-[15px] text-center [&_.eyebrow]:justify-center [&_h1]:mt-4 [&_h1]:mb-[11px] [&_h1]:font-[Manrope] [&_h1]:text-[49px] [&_h1]:font-semibold [&_h1]:leading-[1.13] [&_h1]:tracking-[-3.2px] [&_h1]:text-[#24342a] [&_h1_span]:text-[#71836d] [&>p:last-child]:mx-auto [&>p:last-child]:my-0 [&>p:last-child]:max-w-[410px] [&>p:last-child]:text-base [&>p:last-child]:leading-[1.8] [&>p:last-child]:text-[#788078] max-[680px]:pb-[31px] max-[680px]:[&_h1]:text-[41px] max-[680px]:[&>p:last-child]:text-sm">
        <p className="mb-0 flex items-center justify-center gap-2 text-[11px] font-bold uppercase tracking-[1.45px] text-[#68776c]">
          <span className="inline-block h-px w-[25px] bg-[#a5834a]" /> INDIA, FROM LOCAL TO NATIONAL
        </p>
        <h1>
          Find your public
          <br />
          <span>servant here.</span>
        </h1>
        <p>
          Choose your state, then explore districts and the people serving your
          area.
        </p>
      </div>
      <div className="grid grid-cols-[1fr_.88fr] items-stretch gap-4 max-[760px]:grid-cols-1">
        <div className="min-h-[600px] rounded-lg border border-[#e5e8e0] bg-white px-[23px] py-[22px] max-[900px]:p-[18px] max-[680px]:min-h-0 max-[680px]:p-[17px]">
          <div className="flex items-start justify-between">
            <div>
              <p className="mb-[5px] text-[11px] font-bold uppercase tracking-[1.45px] text-[#68776c]">
                STEP{" "}
                {selectedState
                  ? String(selectedAreas.length + 2).padStart(2, "0")
                  : "01"}
              </p>
              <h2 className="m-0 font-[Manrope] text-[21px] font-bold text-[#2d3d31]">
                {lastArea?.name || selectedState || "Choose a state or UT"}
              </h2>
            </div>
            {selectedState && (
              <button className="flex cursor-pointer items-center gap-[5px] border-0 bg-transparent text-[13px] font-semibold text-[#60745f]" onClick={clearRegion}>
                <ArrowLeft size={15} /> All regions
              </button>
            )}
          </div>
          {!selectedState ? (
            <>
              <p className="my-[9px] mb-[15px] text-[13px] text-[#879087]">
                Select a region to begin exploring its public directory.
              </p>
              <div className="mb-[10px] flex items-center gap-[7px] border-y border-[#eaebe5] py-[11px] text-[11px] tracking-[.7px] text-[#899188]">
                <span className="text-[11px]">STATES</span>
                <strong className="mr-2 font-[Manrope] text-base font-bold text-[#3f5b45]">28</strong>
                <span className="text-[11px]">UNION TERRITORIES</span>
                <strong className="mr-2 font-[Manrope] text-base font-bold text-[#3f5b45]">8</strong>
              </div>
              <div className="grid grid-cols-2 gap-x-[7px] gap-y-[5px] max-[900px]:grid-cols-1 max-[680px]:grid-cols-2">
                {regions.map((region) => (
                  <button
                    key={region.name}
                    className="grid min-h-[42px] cursor-pointer grid-cols-[7px_minmax(0,1fr)_auto_13px] items-center gap-[6px] rounded border border-[#eceee8] bg-white px-[7px] text-left text-xs text-[#536156] hover:border-[#cdd8cb] hover:bg-[#f3f5ef] max-[680px]:min-h-[38px] max-[680px]:grid-cols-[6px_minmax(0,1fr)_auto_10px] max-[680px]:gap-1 max-[680px]:px-[5px] max-[680px]:text-[11px]"
                    onClick={() => chooseRegion(region)}
                  >
                    <span className="h-[5px] w-[5px] rounded-full bg-[#8ba18a]" />
                    <span>{region.name}</span>
                    <small className="text-[9px] tracking-[.5px] text-[#9aa197]">{region.type === "State" ? "STATE" : "UT"}</small>
                    <ArrowRight size={15} />
                  </button>
                ))}
              </div>
            </>
          ) : (
            <>
              <div className="my-4 mb-[10px] flex flex-wrap items-center gap-[7px] text-xs text-[#90988e] [&_button]:cursor-pointer [&_button]:border-0 [&_button]:bg-transparent [&_button]:p-0 [&_button]:text-xs [&_button]:text-[#60775f] [&_strong]:font-semibold [&_strong]:text-[#405342]">
                <button onClick={clearRegion}>India</button>
                <span>/</span>
                <button onClick={() => setSelectedAreas([])}>
                  {selectedState}
                </button>
                {selectedAreas.map((area, index) => (
                  <span className="inline-flex items-center gap-[7px]" key={area.code}>
                    <span>/</span>
                    {index < selectedAreas.length - 1 ? (
                      <button onClick={() => goToArea(index + 1)}>
                        {area.name}
                      </button>
                    ) : (
                      <strong>{area.name}</strong>
                    )}
                  </span>
                ))}
              </div>
              {currentFeatures.length > 0 && (
                <>
                  <p className="my-[9px] mb-[15px] text-[13px] text-[#879087]">
                    Choose a {childrenLevel.toLowerCase()} to continue
                    exploring.
                  </p>
                  <div className="mt-[21px] grid grid-cols-2 gap-2 max-[680px]:grid-cols-1">
                    {currentFeatures.map((feature) => (
                      <button
                        className="flex cursor-pointer items-center gap-[7px] rounded border border-[#e6e9e2] bg-[#fbfcf9] px-[9px] py-3 text-left text-[13px] text-[#5d715e] hover:border-[#bac9b8] hover:bg-[#f5f7f1]"
                        key={feature.properties.code}
                        onClick={() => chooseArea(feature.properties)}
                      >
                        <MapPin size={16} />
                        <span className="flex-1 text-[#394b3d]">{feature.properties.name}</span>
                        <ArrowUpRight size={15} />
                      </button>
                    ))}
                  </div>
                </>
              )}
              {currentFeatures.length === 0 && (
                <div className="mt-[18px] flex flex-col items-center gap-2 rounded-md border border-dashed border-[#d8ded5] px-[15px] py-[22px] text-center text-[#7c8e7c]">
                  <MapPin size={23} />
                  <strong className="text-[13px] text-[#485b4a]">
                    {boundaryError
                      ? "Boundary data unavailable"
                      : "No child boundaries imported"}
                  </strong>
                  <span className="text-xs leading-[1.6] text-[#838b82]">
                    {boundaryError ||
                      `Import licensed GeoJSON boundaries for ${lastArea?.name || selectedState} to browse the next administrative level.`}
                  </span>
                </div>
              )}
              <div className="mt-[22px] border-t border-[#eaebe5] pt-[14px]">
                <div className="mb-[6px] flex items-center justify-between">
                  <p className="mb-0 text-[10px] font-bold uppercase tracking-[1.45px] text-[#68776c]">PUBLIC SERVANTS IN THIS AREA</p>
                  <span className="text-[11px] text-[#8a9288]">{lastArea?.name || selectedState}</span>
                </div>
                {representatives.loading || representatives.error ? (
                  <StatusMessage
                    loading={representatives.loading}
                    error={representatives.error}
                  />
                ) : districtMembers.length ? (
                  districtMembers.map((person) => (
                    <Link
                      className="flex items-center gap-[9px] border-b border-[#eef0ea] py-[10px] [&>span:nth-child(2)]:flex [&>span:nth-child(2)]:min-w-0 [&>span:nth-child(2)]:flex-1 [&>span:nth-child(2)]:flex-col [&>span:nth-child(2)]:gap-[3px] [&_strong]:text-[13px] [&_small]:text-xs [&_small]:text-[#899087] [&>svg]:text-[#738571]"
                      to={`/profile/${person.id}`}
                      key={person.id}
                    >
                      <Avatar
                        initials={person.initials || getInitials(person.name)}
                        color={
                          avatarColors[person.id.length % avatarColors.length]
                        }
                        size="small"
                        photoUrl={person.photoUrl}
                        partyLogoUrl={person.partyLogoUrl}
                        partyName={person.party}
                      />
                      <span>
                        <strong>{person.name}</strong>
                        <small>
                          {person.title} ·{" "}
                          {person.constituency ||
                            person.ward ||
                            person.district}
                        </small>
                      </span>
                      <ArrowUpRight size={17} />
                    </Link>
                  ))
                ) : (
                  <div className="flex items-center gap-[9px] border-b border-[#eef0ea] py-[10px] [&>span:nth-child(2)]:flex [&>span:nth-child(2)]:flex-1 [&>span:nth-child(2)]:flex-col [&>span:nth-child(2)]:gap-[3px] [&_strong]:text-[13px] [&_small]:text-xs [&_small]:text-[#899087]">
                    <span className="grid h-[38px] w-[38px] shrink-0 place-items-center rounded-full bg-[#f1f3ed] text-[#7c927c]">
                      <Landmark size={19} />
                    </span>
                    <span>
                      <strong>No published representatives in this area</strong>
                      <small>
                        Listings appear after representatives submit a profile.
                      </small>
                    </span>
                  </div>
                )}
                <button
                  className="mt-3 flex cursor-pointer items-center gap-[5px] border-0 bg-transparent text-xs text-[#667966]"
                  onClick={() => setPopup(true)}
                >
                  Looking for someone not listed? <CircleHelp size={15} />
                </button>
              </div>
            </>
          )}
        </div>
        <div className="relative min-h-[600px] overflow-hidden rounded-lg border border-[#e5e8e0] bg-[#f2f3ec] p-[17px] max-[680px]:h-[440px] max-[760px]:min-h-0">
          <div className="relative z-[2] flex justify-between text-[11px] font-bold tracking-[.8px] text-[#798578]">
            <span>
              <span className="mr-[5px] inline-block h-[6px] w-[6px] rounded-full bg-[#739674]" /> INDIA REGION GUIDE
            </span>
            <span>36 REGIONS</span>
          </div>
          <div className="absolute inset-[45px_0_60px] grid place-items-center overflow-hidden max-[680px]:inset-[43px_0_50px]">
            {selectedState ? (
              <BoundaryMap
                data={mapData}
                level={childrenLevel || "DISTRICT"}
                onSelect={chooseArea}
              />
            ) : (
              <IndiaMapWithLabels
                onClick={(state) => {
                  chooseRegion(state);
                  navigate(`/state/${encodeURIComponent(state.name)}`);
                }}
                onHover={(state) => console.log("Hovered:", state.name)}
              />
            )}
          </div>
          <div className="absolute bottom-4 left-[19px] right-[19px] z-[2] flex justify-between bg-[#f2f3ec]/90 py-1 text-[10px] text-[#818a80]">
            <span>
              <i className="h-[5px] w-[5px] rounded-full bg-[#bd8d4a]" />{" "}
              {selectedState
                ? "Sourced administrative boundaries"
                : "Click a state or UT to explore"}
            </span>
            <span>
              {selectedState
                ? "Map tiles © OpenStreetMap contributors"
                : "Interactive India map"}
            </span>
          </div>
          <div className="absolute right-[15px] bottom-[47px] z-[2] text-right text-[#718070]">
            <span className="font-serif text-[30px] text-[#b68a50]">“</span>
            <p className="m-0 font-[Manrope] text-sm font-semibold leading-[1.5]">
              Good representation begins
              <br />
              with knowing who serves you.
            </p>
            <small className="text-[10px] text-[#8f988c]">A directory for every community</small>
          </div>
        </div>
      </div>
      <div className="mt-4 flex items-start gap-2 rounded-[5px] bg-[#f0f2eb] px-[15px] py-[13px] text-xs leading-[1.65] text-[#738073]">
        <ShieldCheck size={17} />
        <span>
          Boundary outlines appear only after an administrator imports a
          licensed GeoJSON source. These maps do not independently certify
          official jurisdiction or election information.
        </span>
      </div>
      {popup && (
        <div
          className="fixed inset-0 z-50 grid place-items-center bg-[#17241d]/75 p-5 backdrop-blur-[3px]"
          role="presentation"
          onMouseDown={(event) =>
            event.target === event.currentTarget && setPopup(false)
          }
        >
          <section
            className="relative w-full max-w-[390px] rounded-[10px] bg-[#fbfcf8] p-[26px] text-left shadow-[0_20px_70px_#1122153a] max-[680px]:px-5 max-[680px]:py-[23px]"
            role="dialog"
            aria-modal="true"
          >
            <button
              className="absolute top-[14px] right-[14px] cursor-pointer border-0 bg-transparent text-[#758175]"
              onClick={() => setPopup(false)}
              aria-label="Close"
            >
              <X size={20} />
            </button>
            <span className="mb-[15px] grid h-11 w-11 place-items-center rounded-full bg-[#f1f3ed] text-[#7c927c]">
              <Landmark size={21} />
            </span>
            <h2 className="mb-2 mt-0 font-[Manrope] text-[26px] font-bold tracking-[-.5px]">Not on the directory yet</h2>
            <p className="mb-[19px] mt-0 text-sm leading-[1.7] text-[#7b847b]">{unavailableMessage}</p>
            <button
              className="inline-flex cursor-pointer items-center justify-center gap-[9px] rounded-md bg-forest px-[18px] py-[13px] text-xs font-bold text-white hover:bg-forest-dark"
              onClick={() => setPopup(false)}
            >
              Got it <Check size={16} />
            </button>
          </section>
        </div>
      )}
    </main>
  );
}
