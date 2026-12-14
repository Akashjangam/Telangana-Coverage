import { ImageResponse } from "next/og";

export const size = {
  width: 180,
  height: 180,
};

export const contentType = "image/png";

export default function AppleIcon() {
  return new ImageResponse(
    (
      <div
        style={{
          width: "100%",
          height: "100%",
          display: "flex",
          flexDirection: "column",
          alignItems: "center",
          justifyContent: "center",
          background: "#0F2544",
          border: "6px solid #D4AF37",
          position: "relative",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            justifyContent: "center",
            letterSpacing: -4,
            lineHeight: 1,
            fontSize: 88,
            fontWeight: 900,
            fontFamily: "sans-serif",
            marginBottom: 14,
          }}
        >
          <span style={{ color: "#FFFFFF" }}>T</span>
          <span style={{ color: "#F5D061" }}>C</span>
        </div>
        <div
          style={{
            display: "flex",
            fontSize: 14,
            fontWeight: 800,
            letterSpacing: 3,
            color: "#D4AF37",
            fontFamily: "sans-serif",
          }}
        >
          TELANGANA
        </div>
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            height: 14,
            background: "#C8102E",
            display: "flex",
          }}
        />
      </div>
    ),
    {
      ...size,
    }
  );
}
