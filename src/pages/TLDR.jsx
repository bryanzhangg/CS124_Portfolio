import { useLayoutEffect } from "react";
import { Link } from "react-router-dom";
import { featured, number } from "../data/featured";
import roles from "../data/experience";
import contacts from "../data/contact";
import "./TLDR.css";

const summaries = {
  "project-2027dash":
    "Designed the first custom high-speed dashboard PCB for Illinois’ Formula SAE electric car in Altium.",
  "project-bmp390":
    "Co-wrote the STM32 driver for three rocket barometers. It rejects outlier readings over SPI.",
  "project-a220": "Modeled a full-scale Airbus A220 in Siemens NX, including the turbofans and SWISS livery.",
  "project-avbay":
    "Designed, printed and tested battery mounts and a flight computer enclosure for an active roll-control rocket.",
  "project-habitual":
    "Built an Android app that uses Gemini to generate and verify goals, with shared progress in Firebase.",
  "project-wagerly":
    "Built an NBA prediction platform with a CS 124 Honors team using React, Kaggle data and Gemini.",
};

export default function TLDR() {
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: "instant" });
  }, []);
  return (
    <main className="tldr">
      <title>TLDR · Bryan Zhang</title>
      <header className="tldr-bio">
        <div>
          <h1>Bryan Zhang</h1>
          <p className="tldr-degree">Electrical Engineering · Computer Science minor · UIUC</p>
          <p>
            I switched from aerospace to electrical engineering. I work on circuit boards, embedded software
            and mechanical design, with interests in robotics, autonomy and semiconductors.
          </p>
          <span className="tldr-meta">U.S. citizen · Autonomous vehicles, aerospace &amp; defense</span>
        </div>
        <address>
          {contacts.map(({ label, value, href }) => (
            <a key={label} href={href}>
              <span>{label}</span>
              {value}
            </a>
          ))}
        </address>
      </header>
      <div className="tldr-columns">
        <div>
          <h2>Projects</h2>
          <ol className="tldr-projects">
            {featured.map((project, i) => (
              <li key={project.slug}>
                <Link to={project.path}>
                  <span className="tldr-index">{number(i + 1)}</span>
                  <div>
                    <h3>{project.name}</h3>
                    <p>{summaries[project.slug] ?? project.caption}</p>
                  </div>
                  <span aria-hidden="true">↗</span>
                </Link>
              </li>
            ))}
          </ol>
        </div>
        <div>
          <h2>Experience</h2>
          <ol className="tldr-roles">
            {roles.map((item) => (
              <li key={item.id}>
                <div className="tldr-position">
                  <h3>{item.organization}</h3>
                  <span>{item.period}</span>
                </div>
                <strong>{item.role}</strong>
                {(item.summary || item.description) && <p>{item.summary ?? item.description}</p>}
                {item.tags?.length > 0 && <small>{item.tags.join(" · ")}</small>}
              </li>
            ))}
          </ol>
        </div>
      </div>
    </main>
  );
}
