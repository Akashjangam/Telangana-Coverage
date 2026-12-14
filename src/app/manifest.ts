import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Telangana Coverage",
    short_name: "Telangana Coverage",
    description:
      "Latest Telangana Telugu news across all 33 districts — Politics, Hyderabad, Crime, Agriculture, Education, Jobs, and Live TV.",
    start_url: "/te",
    display: "standalone",
    background_color: "#ffffff",
    theme_color: "#0F2544",
    icons: [
      {
        src: "/icon",
        sizes: "64x64",
        type: "image/png",
      },
      {
        src: "/apple-icon",
        sizes: "180x180",
        type: "image/png",
      },
      {
        src: "/icon.png",
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
    ],
  };
}
