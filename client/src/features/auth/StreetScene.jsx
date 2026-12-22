/**
 * A Tenali street in the evening, drawn for the welcome panel: a tiffin centre, a shop with a home above it,
 * a stage with lights, a repair shop and the people between them. Everything Mana Tenali lists, in one view.
 * Colours are the tokens; the ground and far roofs run on past the edges, so it fits a panel of any width.
 */
const GROUND = 372;

/** Someone standing, `x` at their middle. */
const Person = ({ x, y = GROUND, scale = 1, className, skin = 'fill-gold-ink' }) => (
  <g transform={`translate(${x} ${y}) scale(${scale})`}>
    <path d="M-5 0v-20h4V0zM1 0v-20h4V0z" className="fill-forest" />
    <path d="M-9-18v-16a9 9 0 0 1 18 0v16z" className={className} />
    <circle cy="-50" r="6.5" className={skin} />
  </g>
);

const Palm = ({ x, y = GROUND, height }) => (
  <g transform={`translate(${x} ${y})`} className="fill-none stroke-forest-soft" strokeLinecap="round">
    <path d={`M0 0Q6 ${-height / 2} 2 ${-height}`} strokeWidth="5" />
    <g transform={`translate(2 ${-height})`} strokeWidth="6">
      <path d="M0 0Q-16-18-36-2M0 0Q-22-4-32 18M0 0Q16-18 36-2M0 0Q22-4 32 18M0 0Q-4-20-16-26M0 0Q6-20 18-25" />
    </g>
  </g>
);

/** A striped shop awning, hanging from `y`. */
function Awning({ x, y, stripes, className }) {
  return Array.from({ length: stripes }, (_, i) => (
    <path
      key={i}
      d={`M${x + i * 16} ${y}h16v18a8 8 0 0 1-16 0z`}
      className={i % 2 ? 'fill-mint-top' : className}
    />
  ));
}

const Sign = ({ x, y, width, className, children }) => (
  <>
    <rect x={x} y={y} width={width} height="24" rx="4" className={className} />
    <text
      x={x + width / 2}
      y={y + 16.5}
      textAnchor="middle"
      fontSize="13"
      fontWeight="800"
      className="fill-forest font-sans"
    >
      {children}
    </text>
  </>
);

const Skyline = () => (
  <>
    <g className="fill-forest-mid">
      <path d="M-900 372V262h120v-34h90v60h110v-44h130v50h90v-70h110v44h100v-30h84v44h96v90z" />
      <path d="M690 372V270h70v-46h104v60h96v-34h120v52h90v-72h120v44h110v-30h100v128z" />
      {/* The temple gopuram */}
      <path
        transform="translate(66)"
        d="M306 372V236h8v-28h8v-26h8v-24h8v-22h8v-16q22-22 44 0v16h8v22h8v24h8v26h8v28h8v136z"
      />
      <path transform="translate(66)" d="M352 112V92h3v20M366 104V80h3v24M380 112V92h3v20" />
      {/* The water tank */}
      <path d="M612 214q0-22 34-22t34 22v28h-68zM618 242h6v130h-6zM668 242h6v130h-6zM643 242h6v130h-6z" />
    </g>
    <g className="fill-forest-soft">
      <path
        transform="translate(66)"
        d="M322 206h92v3h-92zM330 180h76v3h-76zM338 156h60v3h-60zM346 134h44v3h-44zM314 234h108v3H314z"
      />
    </g>
  </>
);

const TiffinCentre = () => (
  <g>
    <path d="M20 212h168v160H20z" className="fill-forest-soft" />
    <path d="M14 204h180v10H14z" className="fill-forest-line" />
    <Sign x={52} y={222} width={104} className="fill-tile-amber">
      TIFFINS
    </Sign>
    <path d="M32 262h144v110H32z" className="fill-tile-amber" />
    <Person x={112} y={366} scale={1.1} className="fill-brand-green" />
    <Person x={150} y={366} scale={1.05} className="fill-coral-red" />
    {/* The counter, a stack of idli steamers and a stove */}
    <path d="M32 334h144v38H32z" className="fill-forest-line" />
    <path d="M32 330h144v5H32z" className="fill-mint-top" />
    <path d="M44 306h28v8H44zM44 316h28v14H44zM54 300h8v6h-8z" className="fill-ink-muted" />
    <path d="M124 322h26q-2 8-13 8t-13-8z" className="fill-ink" />
    <path
      d="M53 296q-4-5 0-9t0-9M63 296q-4-5 0-9t0-9"
      strokeWidth="2"
      strokeLinecap="round"
      className="fill-none stroke-gold-ink/50"
    />
    <Awning x={24} y={250} stripes={10} className="fill-brand-green" />
  </g>
);

const CornerShop = () => (
  <g>
    <path d="M204 130h128v242H204z" className="fill-forest-line" />
    <path d="M198 122h140v10H198z" className="fill-forest-soft" />
    {/* The home upstairs */}
    <path d="M218 148h32v44h-32zM286 148h32v44h-32z" className="fill-tile-amber" />
    <path
      d="M233 148h2v44h-2zM301 148h2v44h-2zM218 168h32v2h-32zM286 168h32v2h-32z"
      className="fill-forest-line"
    />
    <path d="M260 146h16v52h-16z" className="fill-forest-mid" />
    <path d="M210 196h116v4H210zM210 216h116v4H210z" className="fill-mint-top" />
    <path
      d="M213 200v16M225 200v16M237 200v16M249 200v16M261 200v16M273 200v16M285 200v16M297 200v16M309 200v16M323 200v16"
      strokeWidth="2"
      className="stroke-mint-top"
    />
    <path d="M222 196q-8-8-4-16 6 4 6 12 2-10 9-11-1 9-7 15z" className="fill-lime-banner" />
    <Sign x={212} y={228} width={112} className="fill-lime-banner">
      మన తెనాలి
    </Sign>
    <path d="M214 270h108v102H214z" className="fill-mint-top" />
    <path d="M222 292h44v3h-44zM222 312h44v3h-44zM222 332h44v3h-44z" className="fill-brand-green-deep/40" />
    <path
      d="M225 280h8v12h-8zM247 283h12v9h-12zM224 303h12v9h-12zM252 299h8v13h-8z"
      className="fill-brand-green"
    />
    <path d="M236 279h7v13h-7zM240 300h8v12h-8zM226 320h9v12h-9z" className="fill-coral-red" />
    <path d="M239 323h14v9h-14z" className="fill-gold-ink" />
    <Person x={294} y={372} scale={1.15} className="fill-brand-green-deep" />
    <path d="M214 344h58v28h-58z" className="fill-forest-soft" />
    <Awning x={204} y={258} stripes={8} className="fill-coral-red" />
  </g>
);

const BULBS = [
  [352, 239],
  [370, 249],
  [390, 256],
  [411, 259],
  [434, 260],
  [457, 259],
  [478, 256],
  [498, 249],
  [516, 239],
];

/** An evening programme: a stage, a dancer, and people watching under strings of lights. */
const Stage = () => (
  <g>
    <path d="M345 372V228h5v144zM518 372V228h5v144z" className="fill-forest-line" />
    <path d="M348 236Q434 284 520 236" strokeWidth="1.5" className="fill-none stroke-mint-hero" />
    {BULBS.map(([x, y]) => (
      <circle key={x} cx={x} cy={y + 4} r="3.5" className="fill-tile-amber" />
    ))}
    <path d="M372 280h124v70H372z" className="fill-gold-ink" />
    <path d="M372 280h124v8H372zM372 288q18 26 0 58zM496 288q-18 26 0 58z" className="fill-coral-red" />
    <path d="M404 350l18-62h24l18 62z" className="fill-tile-amber/25" />
    <path d="M362 348h144v24H362z" className="fill-forest-line" />
    <path d="M362 346h144v4H362z" className="fill-mint-top" />
    {/* The dancer */}
    <g className="fill-lime-banner">
      <path d="M421 346l8-26h11l9 26q-14 5-28 0z" />
      <path d="M429 321l1-13h9l1 13z" />
      <circle cx="434.5" cy="301" r="5" />
      <path
        d="M431 310l-12-6 3-11M438 310l13 1 6-9"
        strokeWidth="3"
        strokeLinecap="round"
        strokeLinejoin="round"
        className="fill-none stroke-lime-banner"
      />
    </g>
  </g>
);

const RepairShop = () => (
  <g>
    <path d="M536 236h152v136H536z" className="fill-forest-soft" />
    <path d="M530 228h164v10H530z" className="fill-forest-line" />
    <Sign x={562} y={244} width={100} className="fill-mint-hero">
      REPAIRS
    </Sign>
    <path d="M550 276h124v96H550z" className="fill-tile-amber" />
    <path d="M550 276h124v22H550z" className="fill-forest-line" />
    <path d="M550 282h124M550 288h124M550 294h124" strokeWidth="1.5" className="stroke-forest-soft" />
    {/* Tools on the wall */}
    <path
      d="M568 308v20M580 308v14M592 308v18"
      strokeWidth="4"
      strokeLinecap="round"
      className="stroke-gold-ink"
    />
    <path d="M563 306h10v5h-10zM575 320h10v6h-10z" className="fill-gold-ink" />
    <Person x={648} y={372} scale={1.12} className="fill-brand-green" />
  </g>
);

const Scooter = ({ x }) => (
  <g transform={`translate(${x} ${GROUND})`}>
    <g className="fill-ink">
      <circle cx="0" cy="-3" r="11" />
      <circle cx="56" cy="-3" r="11" />
    </g>
    <g className="fill-border-strong">
      <circle cx="0" cy="-3" r="4.5" />
      <circle cx="56" cy="-3" r="4.5" />
    </g>
    <path
      d="M-12-14Q-10-32 8-32h14q4 0 5 6l2 12h11l7-32h7l6 24q8 4 7 12h-9q-3-7-10-3L43-6H12Q8-18-1-16z"
      className="fill-lime-banner"
    />
    <path d="M-6-37h28q4 0 3 5H-4q-4 0-2-5z" className="fill-ink" />
    <path d="M49-46l-3-8h-8" strokeWidth="3" strokeLinecap="round" className="fill-none stroke-mint-top" />
  </g>
);

export function StreetScene({ className = '' }) {
  return (
    <svg
      viewBox="0 0 708 420"
      preserveAspectRatio="xMidYMax meet"
      aria-hidden="true"
      className={`overflow-visible ${className}`}
    >
      <Skyline />
      <Palm x={-80} height={170} />
      <Palm x={790} height={150} />
      <Palm x={530} height={182} />
      <TiffinCentre />
      <CornerShop />
      <Stage />
      <RepairShop />
      <path d="M-900 372h2600v14H-900z" className="fill-forest-line" />
      <path d="M-900 386h2600v300H-900z" className="fill-forest-mid" />
      <Scooter x={566} />
      <Person x={352} y={378} scale={1.12} className="fill-mint-hero" />
      <Person x={376} y={378} scale={1.02} className="fill-coral-red" />
      <Person x={486} y={378} scale={1.08} className="fill-tile-blue" />
      <Person x={510} y={378} scale={0.72} className="fill-lime-banner" />
      <Person x={190} y={378} scale={1.12} className="fill-tile-blue" />
    </svg>
  );
}
