import { useState } from "react";
import { Input } from "@/components/ui/input";
import { Search, Filter, X } from "lucide-react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";

interface SearchFilterBarProps {
  onSearch: (query: string) => void;
  onFilter: (filters: Record<string, any>) => void;
  filterOptions?: {
    key: string;
    label: string;
    options: { value: string; label: string }[];
  }[];
  placeholder?: string;
}

export function SearchFilterBar({
  onSearch,
  onFilter,
  filterOptions = [],
  placeholder = "Search...",
}: SearchFilterBarProps) {
  const [searchQuery, setSearchQuery] = useState("");
  const [activeFilters, setActiveFilters] = useState<Record<string, string>>({});
  const [showFilters, setShowFilters] = useState(false);

  const handleSearch = (value: string) => {
    setSearchQuery(value);
    onSearch(value);
  };

  const handleFilterChange = (key: string, value: string) => {
    const newFilters = { ...activeFilters };
    if (value === "all" || !value) {
      delete newFilters[key];
    } else {
      newFilters[key] = value;
    }
    setActiveFilters(newFilters);
    onFilter(newFilters);
  };

  const clearFilters = () => {
    setActiveFilters({});
    setSearchQuery("");
    onSearch("");
    onFilter({});
  };

  const hasActiveFilters = Object.keys(activeFilters).length > 0 || searchQuery.length > 0;

  return (
    <div className="space-y-4">
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-3 h-5 w-5" style={{ color: "rgba(254, 254, 253, 0.5)" }} />
          <Input
            type="text"
            placeholder={placeholder}
            value={searchQuery}
            onChange={(e) => handleSearch(e.target.value)}
            className="pl-10 bg-white/5 border-white/10 text-white"
            data-testid="input-search"
          />
        </div>

        {filterOptions.length > 0 && (
          <button
            onClick={() => setShowFilters(!showFilters)}
            data-testid="button-toggle-filters"
            className={`px-4 py-2 rounded-lg flex items-center gap-2 transition-all ${
              showFilters ? "bg-blue-500 text-white" : "bg-white/5 text-white/70 hover:bg-white/10"
            }`}
          >
            <Filter className="h-5 w-5" />
            Filters
            {Object.keys(activeFilters).length > 0 && (
              <span className="px-2 py-0.5 rounded-full bg-white/20 text-xs">
                {Object.keys(activeFilters).length}
              </span>
            )}
          </button>
        )}

        {hasActiveFilters && (
          <button
            onClick={clearFilters}
            data-testid="button-clear-filters"
            className="px-4 py-2 rounded-lg bg-red-500/20 text-red-400 hover:bg-red-500/30 transition-all flex items-center gap-2"
          >
            <X className="h-4 w-4" />
            Clear
          </button>
        )}
      </div>

      {showFilters && filterOptions.length > 0 && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4 p-4 rounded-lg" style={{ background: "rgba(255, 255, 255, 0.05)" }}>
          {filterOptions.map((filter) => (
            <div key={filter.key}>
              <label className="text-sm mb-2 block" style={{ color: "rgba(254, 254, 253, 0.7)" }}>
                {filter.label}
              </label>
              <Select
                value={activeFilters[filter.key] || "all"}
                onValueChange={(value) => handleFilterChange(filter.key, value)}
              >
                <SelectTrigger className="bg-white/5 border-white/10 text-white" data-testid={`select-filter-${filter.key}`}>
                  <SelectValue />
                </SelectTrigger>
                <SelectContent>
                  <SelectItem value="all">All</SelectItem>
                  {filter.options.map((option) => (
                    <SelectItem key={option.value} value={option.value}>
                      {option.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
