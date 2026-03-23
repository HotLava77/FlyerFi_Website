type ScanRewardModalProps = {
  open: boolean;
  onClose: () => void;
  reward: {
    pointsGained: number;
    xpGained: number;
    stampGained: number;
    bonusEvent?: { type: string; label: string; points: number } | null;
    streak: { current: number; longest: number; maintained: boolean };
    stampBoard: { filled: number; total: number; completedBoard: boolean; completedCount: number };
    missionsCompleted: Array<{
      code: string;
      title: string;
      rewardPoints: number;
      rewardXp: number;
    }>;
    totals: {
      totalPoints: number;
      totalScans: number;
      uniqueBusinesses: number;
      xpTotal: number;
      level: number;
      tier: string;
    };
    nextAction?: { type: string; message: string };
  } | null;
};

export function ScanRewardModal({ open, onClose, reward }: ScanRewardModalProps) {
  if (!open || !reward) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center p-4" style={{ background: "rgba(0,0,0,0.7)" }}>
      <div
        className="w-full max-w-md rounded-2xl p-6 shadow-2xl"
        style={{ background: "#0a0e1a", border: "1px solid rgba(255,255,255,0.1)" }}
      >
        <div className="text-center mb-5">
          <h2 className="text-2xl font-bold mb-2" style={{ color: "#fefefd" }}>Scan Complete!</h2>
          <p className="text-4xl font-extrabold text-yellow-400">+{reward.pointsGained} pts</p>
          <p className="text-blue-300 mt-1">+{reward.xpGained} XP</p>
        </div>

        {reward.bonusEvent && (
          <div className="mb-4 rounded-xl p-3 text-center" style={{ background: "rgba(251,191,36,0.1)", border: "1px solid rgba(251,191,36,0.3)" }}>
            <p className="font-bold text-yellow-300">{reward.bonusEvent.label}</p>
            <p className="text-sm text-yellow-200">Bonus +{reward.bonusEvent.points} points</p>
          </div>
        )}

        <div className="grid grid-cols-2 gap-3 mb-4">
          <div className="rounded-lg p-3 bg-white/5 border border-white/10">
            <p className="text-xs" style={{ color: "rgba(254,254,253,0.6)" }}>Streak</p>
            <p className="text-lg font-bold text-orange-400">🔥 {reward.streak.current}</p>
          </div>
          <div className="rounded-lg p-3 bg-white/5 border border-white/10">
            <p className="text-xs" style={{ color: "rgba(254,254,253,0.6)" }}>Stamp Board</p>
            <p className="text-lg font-bold" style={{ color: "#fefefd" }}>
              {reward.stampBoard.filled}/{reward.stampBoard.total}
            </p>
          </div>
        </div>

        {reward.stampBoard.completedBoard && (
          <div className="mb-4 rounded-xl p-3 text-center" style={{ background: "rgba(16,185,129,0.1)", border: "1px solid rgba(16,185,129,0.3)" }}>
            <p className="font-bold text-green-300">🎉 Board Completed!</p>
            <p className="text-sm text-green-200">Total boards: {reward.stampBoard.completedCount}</p>
          </div>
        )}

        {reward.missionsCompleted.length > 0 && (
          <div className="mb-4">
            <p className="text-sm font-semibold mb-2" style={{ color: "#fefefd" }}>Missions Completed</p>
            <div className="space-y-2">
              {reward.missionsCompleted.map((m) => (
                <div key={m.code} className="rounded-lg p-3 bg-white/5 border border-white/10">
                  <p className="text-sm font-medium" style={{ color: "#fefefd" }}>{m.title}</p>
                  <p className="text-xs" style={{ color: "rgba(254,254,253,0.6)" }}>
                    {m.rewardPoints > 0 ? `+${m.rewardPoints} pts ` : ""}
                    {m.rewardXp > 0 ? `+${m.rewardXp} XP` : ""}
                  </p>
                </div>
              ))}
            </div>
          </div>
        )}

        {reward.nextAction && (
          <div className="mb-4 rounded-lg p-3" style={{ background: "rgba(59,130,246,0.1)", border: "1px solid rgba(59,130,246,0.2)" }}>
            <p className="text-sm font-medium text-blue-300">{reward.nextAction.message}</p>
          </div>
        )}

        <button
          onClick={onClose}
          className="w-full rounded-xl font-semibold py-3 transition-colors"
          style={{ background: "#2563EB", color: "#fff" }}
          onMouseEnter={(e) => (e.currentTarget.style.background = "#3B82F6")}
          onMouseLeave={(e) => (e.currentTarget.style.background = "#2563EB")}
        >
          Keep Hunting 🎯
        </button>
      </div>
    </div>
  );
}
