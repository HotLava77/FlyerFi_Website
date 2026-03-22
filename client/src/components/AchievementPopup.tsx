import { useEffect, useState } from "react";
import { Trophy, X, Sparkles } from "lucide-react";
import { Card } from "@/components/ui/card";

interface Achievement {
  id: string;
  type: string;
  name: string;
  description: string;
  icon: string;
  tier: string;
}

interface AchievementPopupProps {
  achievement: Achievement;
  onClose: () => void;
}

export function AchievementPopup({ achievement, onClose }: AchievementPopupProps) {
  const [isVisible, setIsVisible] = useState(false);
  const [isExiting, setIsExiting] = useState(false);

  useEffect(() => {
    setTimeout(() => setIsVisible(true), 100);
    const timer = setTimeout(() => {
      handleClose();
    }, 5000);
    return () => clearTimeout(timer);
  }, []);

  const handleClose = () => {
    setIsExiting(true);
    setTimeout(() => {
      setIsVisible(false);
      onClose();
    }, 300);
  };

  const getTierColor = (tier: string) => {
    switch (tier) {
      case "platinum": return "#E5E4E2";
      case "gold": return "#FFD700";
      case "silver": return "#C0C0C0";
      case "bronze": return "#CD7F32";
      default: return "#708bfc";
    }
  };

  const tierColor = getTierColor(achievement.tier);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center p-4 pointer-events-none"
      style={{
        background: isVisible && !isExiting ? "rgba(0, 0, 0, 0.5)" : "transparent",
        transition: "background 0.3s ease",
      }}
    >
      <div
        className={`pointer-events-auto transform transition-all duration-500 ${
          isVisible && !isExiting
            ? "scale-100 opacity-100 translate-y-0"
            : "scale-75 opacity-0 translate-y-10"
        }`}
      >
        <Card
          className="relative overflow-hidden max-w-md w-full"
          style={{
            background: "linear-gradient(135deg, #1a0533 0%, #0d1a4a 50%, #0a0e1a 100%)",
            border: `2px solid ${tierColor}`,
            boxShadow: `0 0 40px ${tierColor}60`,
          }}
        >
          <div className="absolute inset-0 overflow-hidden">
            <div
              className="absolute inset-0 opacity-20"
              style={{
                background: `radial-gradient(circle at 50% 50%, ${tierColor} 0%, transparent 70%)`,
                animation: "pulse 2s ease-in-out infinite",
              }}
            />
            {[...Array(12)].map((_, i) => (
              <div
                key={i}
                className="absolute"
                style={{
                  left: `${Math.random() * 100}%`,
                  top: `${Math.random() * 100}%`,
                  animation: `sparkle ${1 + Math.random()}s ease-in-out infinite`,
                  animationDelay: `${Math.random() * 2}s`,
                }}
              >
                <Sparkles className="h-4 w-4" style={{ color: tierColor, opacity: 0.6 }} />
              </div>
            ))}
          </div>

          <div className="relative z-10 p-6 text-center">
            <button
              onClick={handleClose}
              className="absolute top-4 right-4 p-1 rounded-full hover:bg-white/10 transition-colors"
              data-testid="button-close-achievement"
            >
              <X className="h-5 w-5" style={{ color: "#fefefd" }} />
            </button>

            <div className="mb-4 flex justify-center">
              <div
                className="relative w-24 h-24 rounded-full flex items-center justify-center animate-bounce"
                style={{
                  background: `linear-gradient(135deg, ${tierColor}40 0%, ${tierColor}20 100%)`,
                  boxShadow: `0 0 30px ${tierColor}80`,
                }}
              >
                <div className="text-6xl" style={{ filter: `drop-shadow(0 0 15px ${tierColor})` }}>
                  {achievement.icon}
                </div>
              </div>
            </div>

            <h2 className="text-2xl font-extrabold mb-2" style={{ color: "#fefefd" }}>
              🎉 Achievement Unlocked!
            </h2>

            <h3 className="text-3xl font-extrabold mb-3" style={{ color: tierColor, textShadow: `0 0 20px ${tierColor}80` }}>
              {achievement.name}
            </h3>

            <p className="text-lg mb-4" style={{ color: "rgba(254, 254, 253, 0.8)" }}>
              {achievement.description}
            </p>

            <div
              className="inline-flex items-center gap-2 px-4 py-2 rounded-full font-bold text-sm uppercase"
              style={{
                background: `${tierColor}30`,
                color: tierColor,
                border: `2px solid ${tierColor}`,
                boxShadow: `0 0 15px ${tierColor}40`,
              }}
            >
              <Trophy className="h-4 w-4" />
              {achievement.tier} Tier
            </div>
          </div>
        </Card>
      </div>

      <style>{`
        @keyframes pulse {
          0%, 100% { opacity: 0.15; transform: scale(1); }
          50% { opacity: 0.3; transform: scale(1.05); }
        }
        @keyframes sparkle {
          0%, 100% { opacity: 0; transform: scale(0) rotate(0deg); }
          50% { opacity: 1; transform: scale(1) rotate(180deg); }
        }
      `}</style>
    </div>
  );
}

export function useAchievementPopup() {
  const [currentAchievement, setCurrentAchievement] = useState<Achievement | null>(null);

  const showAchievement = (achievement: Achievement) => {
    setCurrentAchievement(achievement);
  };

  const hideAchievement = () => {
    setCurrentAchievement(null);
  };

  return {
    currentAchievement,
    showAchievement,
    hideAchievement,
    AchievementPopup: currentAchievement ? (
      <AchievementPopup achievement={currentAchievement} onClose={hideAchievement} />
    ) : null,
  };
}
