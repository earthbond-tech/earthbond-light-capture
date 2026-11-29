import { createFileRoute } from "@tanstack/react-router";
import { EquipmentPage } from "@/features/equipment/EquipmentPage";
import equipmentCss from "@/features/equipment/equipment.css?url";

const TITLE = "Installer Equipment Price List | Earthbond";
const DESC = "Earthbond installer prices for approved inverters, batteries, solar panels and all-in-one systems. Build an order and download it as a PDF.";

export const Route = createFileRoute("/equipment")({
  head: () => ({
    meta: [
      { title: TITLE },
      { name: "description", content: DESC },
    ],
    links: [
      { rel: "preconnect", href: "https://fonts.googleapis.com" },
      { rel: "preconnect", href: "https://fonts.gstatic.com", crossOrigin: "anonymous" },
      { rel: "stylesheet", href: "https://fonts.googleapis.com/css2?family=Roboto+Condensed:ital,wght@0,100..900;1,100..900&family=News+Cycle:wght@400;700&display=swap" },
      { rel: "stylesheet", href: equipmentCss },
    ],
  }),
  component: EquipmentPage,
});
