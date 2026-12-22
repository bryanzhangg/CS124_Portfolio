import "./SectionTitle.css";

export default function SectionTitle({ id, children }) {
  return (
    <div className="title-rail">
      <h2 className="section-title" id={id}>
        {children}
        <span aria-hidden="true">{children}</span>
      </h2>
    </div>
  );
}
