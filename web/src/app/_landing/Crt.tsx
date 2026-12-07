// #crt-chroma is applied to <html> in globals.css, so it must stay mounted while the layers are.
export function Crt() {
  return (
    <div className="crt" aria-hidden="true">
      <svg className="absolute size-0">
        <filter id="crt-chroma" x="0%" y="0%" width="100%" height="100%">
          <feOffset in="SourceGraphic" dx="-0.8" dy="0" result="r" />
          <feColorMatrix in="r" type="matrix" values="1 0 0 0 0  0 0 0 0 0  0 0 0 0 0  0 0 0 1 0" result="rOnly" />
          <feOffset in="SourceGraphic" dx="0.8" dy="0" result="b" />
          <feColorMatrix in="b" type="matrix" values="0 0 0 0 0  0 0 0 0 0  0 0 1 0 0  0 0 0 1 0" result="bOnly" />
          <feColorMatrix in="SourceGraphic" type="matrix" values="0 0 0 0 0  0 1 0 0 0  0 0 0 0 0  0 0 0 1 0" result="gOnly" />
          <feBlend in="rOnly" in2="gOnly" mode="screen" result="rg" />
          <feBlend in="rg" in2="bOnly" mode="screen" />
        </filter>
      </svg>
      <div className="crt-grain" />
      <div className="crt-vignette" />
      <div className="crt-glare" />
      <div className="crt-scanlines" />
      <div className="crt-bezel" />
    </div>
  );
}
