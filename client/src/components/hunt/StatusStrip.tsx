type StatusStripProps = {
  level: number;
  xpTotal: number;
  currentStreak: number;
  totalPoints: number;
};

export function StatusStrip({ level, xpTotal, currentStreak, totalPoints }: StatusStripProps) {
  const xpIntoLevel = xpTotal % 100;
  const xpPercent = Math.min((xpIntoLevel / 100) * 100, 100);

  return (
    <div className="grid grid-cols-2 md:grid-cols-4 gap-4">
      <div className="rounded-xl p-4 bg-white/5 border border-white/10">
        <p className="text-xs mb-1" style={{ color: "rgba(254,254,253,0.6)" }}>Level</p>
        <p className="text-2xl font-bold" style={{ color: "#fefefd" }}>{level}</p>
      </div>

      <div className="rounded-xl p-4 bg-white/5 border border-white/10">
        <div className="flex items-center justify-between mb-2">
          <p className="text-xs" style={{ color: "rgba(254,254,253,0.6)" }}>XP Progress</p>
          <p className="text-xs" style={{ color: "rgba(254,254,253,0.7)" }}>{xpIntoLevel}/100</p>
        </div>
        <div className="h-2 rounded-full overflow-hidden" style={{ background: "rgba(255,255,255,0.1)" }}>
          <div
            className="h-full bg-gradient-to-r from-blue-500 to-purple-500 transition-all"
            style={{ width: `${xpPercent}%` }}
          />
        </div>
      </div>

      <div className="rounded-xl p-4 bg-white/5 border border-white/10">
        <p className="text-xs mb-1" style={{ color: "rgba(254,254,253,0.6)" }}>Streak</p>
        <p className="text-2xl font-bold text-orange-400">🔥 {currentStreak}</p>
      </div>

      <div className="rounded-xl p-4 bg-white/5 border border-white/10">
        <p className="text-xs mb-1" style={{ color: "rgba(254,254,253,0.6)" }}>Points</p>
        <p className="text-2xl font-bold text-yellow-400">{totalPoints}</p>
      </div>
    </div>
  );
}
