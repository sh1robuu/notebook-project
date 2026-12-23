function Plastid({ x, y, a }: { x: number; y: number; a: number }) {
  return (
    <g transform={`translate(${x} ${y}) rotate(${a})`}>
      <ellipse
        rx="43"
        ry="22"
        stroke="#197552"
        fill="#84cf72"
        strokeWidth="3"
      />
      <ellipse rx="38" ry="17" fill="#c5ef8e" />
      <path stroke="#358f54" d="M-32 0H32" />
      {[-21, 0, 21].map((dx) => (
        <path
          key={dx}
          transform={`translate(${dx} 0)`}
          d="M-6 -9H6M-6 -3H6M-6 3H6M-6 9H6"
          strokeLinecap="round"
          stroke="#237749"
          strokeWidth="4"
        />
      ))}
    </g>
  );
}
function Mito({ x, y, a }: { x: number; y: number; a: number }) {
  return (
    <g
      transform={`translate(${x} ${y}) rotate(${a})`}
      stroke="#b65224"
      strokeWidth="3"
    >
      <path
        d="M-43 2Q-39 -26 -10 -21Q15 -14 28 -19C56 -20 53 15 22 21Q10 24 -15 19Q-42 28 -43 2"
        fill="#ffa855"
      />
      <path
        d="M-34 7Q-26 -28 -21 2T-7 3T7 2T21 0Q23 16 36 -7"
        strokeLinecap="round"
        fill="none"
      />
    </g>
  );
}
export function CellPlate({ plant }: { plant: boolean }) {
  return (
    <g>
      {plant ? (
        <>
          <rect
            x="240"
            y="54"
            width="544"
            height="460"
            rx="85"
            fill="#a8d38c"
            stroke="#4a894c"
            strokeWidth="6"
          />
          <rect
            x="257"
            y="71"
            width="510"
            height="426"
            rx="70"
            stroke="#167c66"
            strokeWidth="6"
            fill="#edf7d6"
          />
          <path
            d="M395 155 Q500 103 627 147 C705 169 721 301 660 373 Q608 438 444 392 C383 366 464 302 396 235 Q354 173 395 155"
            fill="#bee7fa"
            stroke="#559cbe"
            strokeWidth="4"
          />
          <Plastid x={338} y={118} a={-21} />
          <Plastid x={584} y={104} a={10} />
          <Plastid x={718} y={196} a={63} />
          <Plastid x={414} y={439} a={26} />
        </>
      ) : (
        <ellipse
          cx="512"
          cy="288"
          rx="267"
          ry="226"
          fill="#fbeade"
          stroke="#c36c55"
          strokeWidth="8"
        />
      )}
      <Mito x={plant ? 710 : 643} y={plant ? 350 : 378} a={-43} />
      <Mito x={plant ? 483 : 378} y={plant ? 103 : 152} a={13} />
      <g transform={plant ? "translate(340 290)" : "translate(467 273)"}>
        <circle
          r={plant ? 64 : 87}
          fill="#cdb7ed"
          stroke="#7653a9"
          strokeWidth="5"
        />
        <circle
          r={plant ? 56 : 78}
          stroke="#a27cd1"
          strokeWidth="3"
          fill="none"
        />
        <circle cx="-12" cy="9" r={plant ? 21 : 30} fill="#8562b6" />
        {[-1, 1].map((k) => (
          <path
            key={k}
            transform={`scale(${k})`}
            fill="none"
            stroke="#a07aca"
            strokeLinecap="round"
            strokeWidth="4"
            d="M-29 -28Q4 -48 21 -20T42 0"
          />
        ))}
      </g>
      <g
        transform={
          plant ? "translate(564 456)" : "translate(627 202) rotate(-26)"
        }
      >
        {[0, 1, 2, 3].map((n) => (
          <path
            key={n}
            transform={`translate(0 ${n * 12 - 18})`}
            d="M-44 -6Q0 12 44 -6"
            stroke="#d56986"
            fill="none"
            strokeWidth="8"
            strokeLinecap="round"
          />
        ))}
        <circle cx="55" cy="-20" r="7" fill="#ef90a7" />
        <circle cx="-57" cy="7" r="6" fill="#ef90a7" />
      </g>
      {!plant && (
        <g fill="#78c4c5" stroke="#398890" strokeWidth="3">
          {[
            [333, 320],
            [354, 345],
            [323, 361],
            [562, 120],
            [697, 285],
          ].map(([x, y]) => (
            <circle key={x} cx={x} cy={y} r="12" />
          ))}
        </g>
      )}
    </g>
  );
}
