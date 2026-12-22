import { useEffect, useRef } from "react";
import { headshot } from "../../data/featured";
import { mountPortrait } from "./portrait";
import "./About.css";

export default function About() {
  const portrait = useRef(null);
  useEffect(() => mountPortrait(portrait.current), []);

  return (
    <section id="about" className="about-section" aria-labelledby="about-name">
      <button
        ref={portrait}
        type="button"
        className="about-portrait"
        aria-label="Reveal Bryan Zhang’s photograph"
        aria-pressed="false"
      >
        <canvas aria-hidden="true" />
        <img className="portrait-shade" src={headshot} alt="" draggable="false" />
        <img className="portrait-photo" src={headshot} alt="" draggable="false" />
      </button>

      <div className="about-copy">
        <h2 id="about-name" className="about-heading">
          Bryan <span>Zhang</span>
        </h2>
        <p>
          Hi! I'm Bryan and I study <strong>Electrical Engineering</strong> and <strong>Computer Science</strong> at UIUC.
        </p>
        <p>
          As a member of <strong>Illini Electric Motorsports, CUBE Consulting</strong>, and a collaborator with the <strong>ACRL and SSL</strong> research groups, I combine electronics, software, and mechanical design to build high-impact products and solutions.
        </p>
        <p>
          I'm interested in <strong>autonomy, robotics, PCB design, and semiconductors</strong>. If you'd like to reach out about any of these areas, whether just to chat or because you have an opportunity, I'd love to hear about it. Reach out through the links below!
        </p>
        <span className="about-citizenship">U.S. Citizen</span>
      </div>
    </section>
  );
}
