import type { Category } from "@/data/games";

export type Filter = "All" | Category;

export default function CategoryFilter({ categories, active, onChange }: {
  categories: Filter[]; active: Filter; onChange: (c: Filter) => void;
}) {
  return (
    <div role="group" aria-label="Filter games by category" className="-mx-5 flex gap-2 overflow-x-auto px-5 pb-2 sm:mx-0 sm:flex-wrap sm:justify-center sm:overflow-visible sm:px-0 [scrollbar-width:none]">
      {categories.map((c) => {
        const on = c === active;
        return (
          <button
            key={c} type="button" aria-pressed={on} onClick={() => onChange(c)}
            className={`min-h-11 shrink-0 rounded-full border-2 px-5 text-[15px] font-semibold transition ${
              on ? "border-lav-strong bg-lav-strong text-white" : "border-line bg-white hover:border-lav"
            }`}
          >
            {c}
          </button>
        );
      })}
    </div>
  );
}
