import { ShaderGradient, ShaderGradientCanvas } from "@shadergradient/react";

export default function ColorField() {
  return (
    <ShaderGradientCanvas
      pixelDensity={0.65}
      pointerEvents="none"
      powerPreference="low-power"
      style={{ height: "100%", width: "100%" }}
    >
      <ShaderGradient
        type="plane"
        control="props"
        lightType="3d"
        animate="on"
        grain="off"
        brightness={1.25}
        color1="#ff7196"
        color2="#ffd9c8"
        color3="#9671ee"
        uTime={1.8}
        uSpeed={0.14}
        uStrength={3.1}
        uFrequency={4.4}
      />
    </ShaderGradientCanvas>
  );
}
