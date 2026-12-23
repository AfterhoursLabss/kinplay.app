import type { Category } from "@/data/games";

export type Filter = "All" | Category;

/** Category chips for tablets and desktops. Phones use a menu instead (see GameGrid). */
export default function CategoryFilter({ categories, active, onChange }: {
  categories: Filter[]; active: Filter; onChange: (c: Filter) => void;
}) {
  return (
    <div role="group" aria-label="Filter games by category" className="flex flex-wrap justify-center gap-2">
      {categories.map((c) => {
        const on = c === active;
        return (
          <button
            key={c} type="button" aria-pressed={on} onClick={() => onChange(c)}
            className={`btn-3d min-h-11 shrink-0 rounded-full border-2 px-5 text-[15px] font-bold [--depth:3px] ${
              on ? "border-lav-strong bg-lav-strong text-white [--edge:var(--lav-edge)]" : "border-line bg-card [--edge:var(--line)]"
            }`}
          >
            {c}
          </button>
        );
      })}
    </div>
  );
}
