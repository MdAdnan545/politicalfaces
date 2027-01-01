import { useEffect, useRef } from "react";
import { IndiaMap } from "indiamap";

export default function IndiaMapWithLabels({ onClick, onHover }) {
  const mapRef = useRef(null);
  useEffect(() => {
    const svg = mapRef.current?.querySelector("svg");
    if (!svg) return undefined;
    const labels = document.createElementNS("http://www.w3.org/2000/svg", "g");
    labels.setAttribute("aria-hidden", "true");
    labels.setAttribute("class", "india-map-labels");

    svg.querySelectorAll("path[id][name]").forEach((path) => {
      const bounds = path.getBBox();
      if (!bounds.width || !bounds.height) return;
      const label = document.createElementNS(
        "http://www.w3.org/2000/svg",
        "text",
      );
      label.setAttribute("x", String(bounds.x + bounds.width / 2));
      label.setAttribute("y", String(bounds.y + bounds.height / 2));
      label.setAttribute("text-anchor", "middle");
      label.setAttribute("dominant-baseline", "central");
      label.setAttribute("class", "india-map-label");
      label.textContent = path.getAttribute("name");
      labels.appendChild(label);
    });

    svg.appendChild(labels);
    return () => labels.remove();
  }, []);

  return (
    <div ref={mapRef} className="india-map-container">
      <IndiaMap
        width="100%"
        height="100%"
        zoom={1}
        onClick={onClick}
        onHover={onHover}
      />
    </div>
  );
}
