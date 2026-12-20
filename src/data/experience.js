// Replace these starter entries with your experience, newest first.
// Add or remove entries freely; the timeline grows with the content.
// Put logo files in public/assets/experience/ and set logo to "/assets/experience/filename.png".
// Leave logo empty to show the bordered square without an image.
// status: "upcoming" or "current" shows by default; "past" goes under Show more.
// Update status when a role starts or ends. Array order is preserved within each group.
const experience = [
  {
    id: "incoming-experience",
    status: "upcoming",
    period: "May 2027 — Aug. 2027",
    role: "Incoming Field Applications Engineering Intern",
    organization: "Texas Instruments",
    logo: "/assets/experience/ti_logo.jpg",
  },
  {
    id: "experience-1",
    status: "current",
    period: "Aug. 2026 — Present",
    role: "Circuit Design and Software Engineer",
    organization: "Illini Electric Motorsports",
    summary: "Designed driver electronics from schematics through PCB layout and wrote nonblocking lamp checks for the dashboard and vehicle control unit.",
    logo: "/assets/experience/iem_logo_polychrome.png",
    description: "Creating schematics, laying out PCBs, and writing embedded drivers with Dash Circuits, R&D, and Software.",
    highlights: ["Designed high-speed driver electronics PCBs from schematic capture to layout & routing", "Developed nonblocking rules-required lamp check software for dashboard and Vehicle Control Unit"],
    tags: ["Altium Designer", "WSL/Linux", "STM32", "RTOS"],
  },
  {
    id: "experience-2",
    status: "past",
    period: "Aug. 2025 — Aug. 2026",
    role: "Airframe Avionics Engineer",
    organization: "Liquid Rocketry at Illinois",
    summary: "Co-developed the redundant barometer driver and designed battery mounts and a TeleMega enclosure for a roll-controlled rocket tested in flight at 9 g.",
    logo: "/assets/experience/LRI_transparent.avif",
    description: "Contributed end-to-end to the avionics and controls  of our first active roll-controlled rocket, Control Freak.",
    highlights: ["Co-developed an embedded driver for a Triple Modular Redundant BMP390 barometer architecture through SPI and STM32", "Designed the avionics bay, owning the battery bay, constrainer, and TeleMega enclosure. Flight validated to 9 g axial acceleration"],
    tags: ["KiCAD", "Siemens NX", "STM32", "CLion", "Soldering"],
  },
  {
    id: "experience-3",
    status: "current",
    period: "Feb. 2026 — Present",
    role: "Technical Consultant",
    organization: "CUBE Consulting",
    summary: "Built an LLM pipeline for a Sequoia-backed startup and supported growth and quality assurance for a YC P25 startup.",
    logo: "/assets/experience/cubelogo.jpg",
    description: "Working with tech startups on product development and growth.",
    highlights: ["Built an end-to-end LLM pipeline for a Sequoia-backed startup", "Facilitating growth and QA for a YC P25 startup"],
    tags: ["FastAPI", "Gemini API", "REST API"]
  }
];

export default experience;
