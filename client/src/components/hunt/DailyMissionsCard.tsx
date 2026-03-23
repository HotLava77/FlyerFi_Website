type Mission = {
  code: string;
  title: string;
  description: string;
  progress: number;
  goal: number;
  completed: boolean;
  rewardPoints: number;
  rewardXp: number;
};

export function DailyMissionsCard({ missions }: { missions: Mission[] }) {
  return (
    <div className="rounded-xl p-4 bg-white/5 border border-white/10">
      <h3 className="font-bold mb-4" style={{ color: "#fefefd" }}>Daily Missions</h3>

      <div className="space-y-4">
        {missions.map((m) => {
          const pct = Math.min((m.progress / m.goal) * 100, 100);
          return (
            <div key={m.code} className="rounded-lg p-3 bg-white/5 border border-white/10">
              <div className="flex items-center justify-between mb-1">
                <div>
                  <p className="text-sm font-medium" style={{ color: "#fefefd" }}>{m.title}</p>
                  <p className="text-xs" style={{ color: "rgba(254,254,253,0.5)" }}>{m.description}</p>
                </div>
                <div className="text-right">
                  <p className="text-xs" style={{ color: "rgba(254,254,253,0.6)" }}>{m.progress}/{m.goal}</p>
                  {m.completed && <p className="text-xs text-green-400">✓ Done</p>}
                </div>
              </div>

              <div className="h-2 rounded-full overflow-hidden my-2" style={{ background: "rgba(255,255,255,0.1)" }}>
                <div
                  className="h-full bg-gradient-to-r from-blue-500 to-teal-400 transition-all"
                  style={{ width: `${pct}%` }}
                />
              </div>

              <p className="text-xs" style={{ color: "rgba(254,254,253,0.6)" }}>
                Reward:{" "}
                {m.rewardPoints > 0 && (
                  <span className="text-yellow-300">+{m.rewardPoints} pts </span>
                )}
                {m.rewardXp > 0 && (
                  <span className="text-blue-300">+{m.rewardXp} XP</span>
                )}
              </p>
            </div>
          );
        })}
      </div>
    </div>
  );
}
