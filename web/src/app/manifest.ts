import { MetadataRoute } from "next";
import { BASE_PATH, BRAND_NAME, BRAND_SHORT_NAME } from "@/lib/site";

export const dynamic = "force-static";
export const revalidate = false;

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: BRAND_NAME,
    short_name: BRAND_SHORT_NAME,
    description: "Senhas e horários de freerolls de poker em tempo real. GGPoker, ACR, WPT, PokerStars, 888poker, PartyPoker e mais.",
    start_url: `${BASE_PATH}/`,
    scope: `${BASE_PATH}/`,
    display: "standalone",
    orientation: "portrait",
    background_color: "#0b0f14",
    theme_color: "#0b0f14",
    lang: "pt-BR",
    icons: [
      {
        src: `${BASE_PATH}/icon-192x192.png`,
        sizes: "192x192",
        type: "image/png",
        purpose: "any",
      },
      {
        src: `${BASE_PATH}/icon-512x512.png`,
        sizes: "512x512",
        type: "image/png",
        purpose: "any",
      },
      {
        src: `${BASE_PATH}/icon-maskable-512x512.png`,
        sizes: "512x512",
        type: "image/png",
        purpose: "maskable",
      },
    ],
    categories: ["sports", "games"],
    screenshots: [
      {
        src: `${BASE_PATH}/screenshot-narrow.png`,
        sizes: "390x844",
        type: "image/png",
        form_factor: "narrow",
      },
    ],
    shortcuts: [
      {
        name: "Hoje",
        short_name: "Hoje",
        description: "Ver freerolls de hoje",
        url: `${BASE_PATH}/?filter=today`,
        icons: [{ src: `${BASE_PATH}/icons/icon-192.png`, sizes: "192x192" }],
      },
      {
        name: "Próximos",
        short_name: "Próximos",
        description: "Ver freerolls agendados",
        url: `${BASE_PATH}/?filter=upcoming`,
        icons: [{ src: `${BASE_PATH}/icons/icon-192.png`, sizes: "192x192" }],
      },
      {
        name: "Com Senha",
        short_name: "Com Senha",
        description: "Ver freerolls com senha disponível",
        url: `${BASE_PATH}/?filter=password`,
        icons: [{ src: `${BASE_PATH}/icons/icon-192.png`, sizes: "192x192" }],
      },
    ],
    related_applications: [],
    prefer_related_applications: false,
  };
}