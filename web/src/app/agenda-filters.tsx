import { DATE_FILTERS, ENTRY_FILTERS, type AgendaCounts, type DateFilter, type EntryFilter } from "@/lib/agenda";

const labels = {
  all: "all",
  today: "today",
  late_registration: "lateRegistration",
  upcoming: "upcoming",
};

export function AgendaFilters({ date, entry, counts, onDate, onEntry, t }: {
  date: DateFilter;
  entry: EntryFilter | null;
  counts: AgendaCounts;
  onDate: (value: DateFilter) => void;
  onEntry: (value: EntryFilter | null) => void;
  t: (key: string) => string;
}) {
  return <>
    <div className="status-filters" role="group" aria-label="Filtrar por data">
      {DATE_FILTERS.map((value) => (
        <button
          key={value}
          aria-pressed={date === value}
          className={`status-filter${value === "late_registration" ? " status-filter-late" : ""}${date === value ? " active" : ""}`}
          onClick={() => {
            onDate(date === value ? "all" : value);
            if (value === "all") onEntry(null);
          }}
        >
          {value === "late_registration" && <span className="live-dot" aria-hidden="true" />}
          {t(labels[value])} <span>{counts[value]}</span>
        </button>
      ))}
      <button
        key="available"
        aria-pressed={entry === "available"}
        className={`status-filter${entry === "available" ? " active" : ""}`}
        onClick={() => onEntry(entry === "available" ? null : "available")}
      >
        {t("withPassword")} <span>{counts.available}</span>
      </button>
    </div>
  </>;
}
