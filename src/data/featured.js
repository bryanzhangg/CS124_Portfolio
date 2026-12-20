import projects from "./projects.js";

const cards = {
  "project-2027dash": { name: "EV Dashboard", category: "PCB design", art: "dash" },
  "project-bmp390": { name: "BMP390 Driver", category: "Embedded software", art: "sensor" },
  "project-a220": {
    name: "Airbus A220-300",
    category: "Surface modeling",
    art: "plane",
    cover: "/assets/projects/a220_render_1.png",
  },
  "project-avbay": { name: "Avionics Bay", category: "Rocketry", art: "avionics" },
  "project-habitual": { name: "Habitual", category: "Android", art: "habit" },
  "project-wagerly": {
    name: "Wagerly",
    category: "Data analysis",
    art: "wagerly",
    cover: "/assets/projects/project-wagerly.png",
  },
};

export const featured = projects.map((project) => {
  return {
    ...project,
    name: project.title,
    category: project.tags?.[0],
    art: "",
    cover: project.image,
    ...cards[project.slug],
    path: "/projects/" + project.slug,
  };
});

export const headshot = "/assets/about/portfolio_headshot.jpg";
export const sections = ["Projects", "Experience", "About", "Contact", "TLDR"];
export const number = (n) => String(n).padStart(2, "0");
