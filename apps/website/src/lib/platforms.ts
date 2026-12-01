
export type Platform = "steam" | "gamepass" | "amazon" | "ea" | "ubisoft";

export const platformInfo: {
  id: Platform;
  label: string;
  logo: string;
}[] = [
  {
    id: "steam",
    label: "Steam",
    logo: "/platforms/Steam_logo.svg",
  },
  {
    id: "gamepass",
    label: "Xbox / Game Pass",
    logo: "/platforms/xbox_logo.svg",
  },
  {
    id: "amazon",
    label: "Amazon Games",
    logo: "/platforms/amazon_logo.svg",
  },
  {
    id: "ea",
    label: "EA",
    logo: "/platforms/ea_logo.svg",
  },
  {
    id: "ubisoft",
    label: "Ubisoft",
    logo: "/platforms/ubisoft_logo.svg",
  },
];
