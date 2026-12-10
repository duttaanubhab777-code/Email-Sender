// Animated background for the entire app: floating glows, a grid, and scan lines.
export default function Backdrop() {
  return (
    <div className="backdrop" aria-hidden="true">
      <span className="blob b1" />
      <span className="blob b2" />
      <span className="blob b3" />
      <span className="grid-lines" />
      <span className="scan" />
    </div>
  );
}
