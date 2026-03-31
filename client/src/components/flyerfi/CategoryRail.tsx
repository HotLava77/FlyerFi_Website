import React from "react";
import { CategoryKey } from "../../game/types";

export interface CategoryOption {
  key: CategoryKey;
  icon: string;
  label: string;
  tint: string;
  bg: string;
  activeBg: string;
  glow: string;
}

interface CategoryRailProps {
  categories: CategoryOption[];
  activeCategory?: CategoryKey;
  onSelect: (category?: CategoryKey) => void;
}

export function CategoryRail({
  categories,
  activeCategory,
  onSelect,
}: CategoryRailProps) {
  return (
    <div className="ff-bottom">
      <div className="ff-cats">
        {categories.map((cat) => {
          const on = activeCategory === cat.key;
          return (
            <button
              key={cat.key}
              className={`ff-cat${on ? " on" : ""}`}
              onClick={() => onSelect(on ? undefined : cat.key)}
              style={{
                color: on ? cat.tint : undefined,
                background: on ? "rgba(255,255,255,0.04)" : "transparent",
                border: on
                  ? `1px solid ${cat.tint}48`
                  : "1px solid transparent",
                boxShadow: on ? `inset 0 0 10px ${cat.tint}20` : "none",
              }}
            >
              <div
                className="ff-cat-ic"
                style={{
                  color: cat.tint,
                  background: on ? cat.activeBg : cat.bg,
                  borderColor: on
                    ? `${cat.tint}80`
                    : "rgba(255,255,255,0.12)",
                  boxShadow: on ? cat.glow : "none",
                }}
              >
                {cat.icon}
              </div>
              <div
                className="ff-cat-lb"
                style={{ color: on ? cat.tint : undefined }}
              >
                {cat.label}
              </div>
            </button>
          );
        })}
      </div>
    </div>
  );
}
