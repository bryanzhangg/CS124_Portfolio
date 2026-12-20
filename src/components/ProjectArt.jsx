export default function ProjectArt({ project }) {
  return (
    <span className={`art ${project.art}`} aria-hidden="true">
      {project.art === "habit" ? (
        <svg viewBox="0 0 400 250" fill="none">
          <g stroke="#92d9bd" strokeWidth="1.1">
            {Array.from({ length: 18 }, (_, j) => (
              <ellipse
                key={j}
                cx="200"
                cy="125"
                rx={79 + j * 0.6}
                ry={27 + j * 2.45}
                transform={`rotate(${-55 + j * 7} 200 125)`}
                opacity={0.24 + 0.031 * j}
              />
            ))}
          </g>
          <path d="M180 123L195 138L224 108" stroke="#dcffec" strokeWidth="5" strokeLinecap="round" />
        </svg>
      ) : (
        <img src={project.cover} alt="" decoding="async" draggable="false" />
      )}
    </span>
  );
}
