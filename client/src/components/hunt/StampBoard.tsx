type StampBoardProps = {
  filled: number;
  total: number;
  completedCount?: number;
};

export function StampBoard({ filled, total, completedCount = 0 }: StampBoardProps) {
  return (
    <div className="rounded-xl p-4 bg-white/5 border border-white/10">
      <div className="flex items-center justify-between mb-3">
        <h3 className="font-bold" style={{ color: "#fefefd" }}>Stamp Board</h3>
        <span className="text-sm" style={{ color: "rgba(254,254,253,0.6)" }}>{filled}/{total}</span>
      </div>

      <div className="grid grid-cols-6 gap-2 mb-3">
        {Array.from({ length: total }).map((_, i) => {
          const active = i < filled;
          return (
            <div
              key={i}
              className="h-12 rounded-lg border flex items-center justify-center text-sm"
              style={{
                background: active ? "rgba(251,191,36,0.2)" : "rgba(255,255,255,0.05)",
                borderColor: active ? "#FBBF24" : "rgba(255,255,255,0.1)",
                color: active ? "#FCD34D" : "rgba(255,255,255,0.3)",
              }}
            >
              ★
            </div>
          );
        })}
      </div>

      <p className="text-xs" style={{ color: "rgba(254,254,253,0.6)" }}>
        Boards completed:{" "}
        <span style={{ color: "#fefefd", fontWeight: 600 }}>{completedCount}</span>
      </p>
    </div>
  );
}
