import { ImageResponse } from "next/og";

export const size = {
  width: 64,
  height: 64,
};

export const contentType = "image/png";

export default function Icon() {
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
          borderRadius: 14,
          border: "3px solid #D4AF37",
          position: "relative",
          overflow: "hidden",
        }}
      >
        <div
          style={{
            display: "flex",
            alignItems: "baseline",
            justifyContent: "center",
            letterSpacing: -2,
            lineHeight: 1,
            fontSize: 34,
            fontWeight: 900,
            fontFamily: "sans-serif",
            marginBottom: 4,
          }}
        >
          <span style={{ color: "#FFFFFF" }}>T</span>
          <span style={{ color: "#F5D061" }}>C</span>
        </div>
        <div
          style={{
            position: "absolute",
            bottom: 0,
            left: 0,
            right: 0,
            height: 7,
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
