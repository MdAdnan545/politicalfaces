import { Link, useSearchParams } from "react-router-dom";

const postCategories = ["Top trending", "Upcoming campaigns", "Elections", "Latest news", "Political events"];

export default function PostCategoryBar() {
  const [params] = useSearchParams();
  const selected = params.get("category") || "";
  return (
    <nav
      className="sticky top-[88px] z-10 border-b border-[#e4e6df] bg-white max-[680px]:top-[72px]"
      aria-label="Post categories"
    >
      <div className="mx-auto flex max-w-[1320px] gap-2 overflow-x-auto px-5 py-3 sm:px-8 lg:px-10">
        {postCategories.map((category) => (
          <Link
            key={category}
            to={selected === category ? "/" : `/?category=${encodeURIComponent(category)}`}
            aria-current={selected === category ? "page" : undefined}
            className={`shrink-0 rounded-full border px-4 py-2 text-sm font-semibold transition ${
              selected === category
                ? "border-[#264d3a] bg-[#264d3a] text-white"
                : "border-[#e4e8e0] bg-[#fcfcf8] text-[#566458] hover:border-[#b8c9b8] hover:text-[#264d3a]"
            }`}
          >
            {category}
          </Link>
        ))}
      </div>
    </nav>
  );
}
