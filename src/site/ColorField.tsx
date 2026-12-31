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
        color1="#ff4930"
        color2="#ffad78"
        color3="#f32543"
        uTime={1.8}
        uSpeed={0.14}
        uStrength={1.2}
        uFrequency={2.2}
      />
    </ShaderGradientCanvas>
  );
}
