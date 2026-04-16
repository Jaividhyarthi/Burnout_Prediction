import React, { useEffect, useState } from "react";
import { motion } from "framer-motion";

const colorMap = { LOW: "#CBFF4D", MODERATE: "#F97316", HIGH: "#FF2D20", "N/A": "#5E7062" };

export default function RiskGauge({ score = 0, level = "N/A", size = "default" }) {
  const [val, setVal] = useState(0);
  const color = colorMap[level] || "#5E7062";
  const isLarge = size === "large";

  useEffect(() => { const t = setTimeout(() => setVal(score), 100); return () => clearTimeout(t); }, [score]);

  return (
    <div className="flex flex-col items-center" data-testid="risk-gauge">
      <span className="font-display text-[10px] text-acid tracking-[4px] mb-3">BURNOUT RISK SCORE</span>
      <span className={`font-display ${isLarge ? "text-[120px]" : "text-[80px]"} leading-none`} style={{ color }} data-testid="risk-score-value">{val}</span>
      <div className="w-full h-px mt-3 mb-3" style={{ backgroundColor: color }} />
      <span className="font-display text-[14px] tracking-[2px]" style={{ color }} data-testid="risk-level-badge">{level}</span>
    </div>
  );
}
