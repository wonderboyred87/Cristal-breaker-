import React from 'react';

interface CrackOverlayProps {
  stage: 1 | 2 | 3 | 4 | 5;
  glowColor: string;
}

export const CrackOverlay: React.FC<CrackOverlayProps> = ({ stage, glowColor }) => {
  if (stage === 1) return null;

  return (
    <svg
      viewBox="0 0 200 200"
      className="pointer-events-none absolute inset-0 h-full w-full"
      aria-hidden="true"
    >
      <defs>
        <radialGradient id="fractureDeepCore" cx="50%" cy="52%" r="30%">
          <stop offset="0%" stopColor={glowColor} stopOpacity="0.32" />
          <stop offset="65%" stopColor={glowColor} stopOpacity="0.06" />
          <stop offset="100%" stopColor={glowColor} stopOpacity="0" />
        </radialGradient>
      </defs>

      {/* Stage 2+: Tapered dark obsidian crevices carved into the rock */}
      {stage >= 2 && (
        <g>
          <polygon
            points="96,95 88,78 93,62 84,48 90,62 85,79"
            fill="#040814"
            fillOpacity="0.86"
          />
          <polygon
            points="96,95 113,84 126,72 111,87"
            fill="#040814"
            fillOpacity="0.82"
          />
          <polygon
            points="96,95 82,110 74,119 85,109"
            fill="#040814"
            fillOpacity="0.8"
          />
        </g>
      )}

      {/* Stage 3+: Deep branching mineral fissures */}
      {stage >= 3 && (
        <g>
          <polygon
            points="83,109 67,121 51,115 66,125 85,112"
            fill="#040814"
            fillOpacity="0.88"
          />
          <polygon
            points="96,95 112,107 131,123 144,119 129,126 110,110"
            fill="#040814"
            fillOpacity="0.86"
          />
          <polygon
            points="84,110 76,133 65,146 79,134"
            fill="#040814"
            fillOpacity="0.84"
          />
          <polygon
            points="90,82 69,89 54,82 69,92"
            fill="#040814"
            fillOpacity="0.78"
          />
        </g>
      )}

      {/* Stage 4+: Heavy fracture network splitting outer plating */}
      {stage >= 4 && (
        <g>
          <polygon
            points="103,64 118,46 107,65"
            fill="#040814"
            fillOpacity="0.84"
          />
          <polygon
            points="126,75 148,85 154,100 144,87"
            fill="#040814"
            fillOpacity="0.84"
          />
          <polygon
            points="108,108 103,136 96,158 107,136"
            fill="#040814"
            fillOpacity="0.88"
          />
          <polygon
            points="68,122 47,135 66,126"
            fill="#040814"
            fillOpacity="0.82"
          />
          <path
            d="M 96 95 L 87 79 L 92 64 M 96 95 L 112 86 M 96 95 L 84 110 L 68 122 M 96 95 L 111 108 L 128 123"
            fill="none"
            stroke={glowColor}
            strokeWidth="1.05"
            strokeOpacity="0.34"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}

      {/* Stage 5: Imminent structural collapse with inner crystal glow bleeding from crevices */}
      {stage >= 5 && (
        <g>
          <circle cx="98" cy="100" r="44" fill="url(#fractureDeepCore)" />
          <polygon
            points="96,95 75,67 60,52 78,66"
            fill="#020617"
            fillOpacity="0.92"
          />
          <polygon
            points="96,95 130,96 155,94 129,99"
            fill="#020617"
            fillOpacity="0.9"
          />
          <polygon
            points="127,124 146,143 130,122"
            fill="#020617"
            fillOpacity="0.88"
          />
          <path
            d="M 96 95 L 77 67 M 96 95 L 129 97 M 96 95 L 104 136 L 98 152 M 84 110 L 68 123 L 52 116"
            fill="none"
            stroke={glowColor}
            strokeWidth="1.4"
            strokeOpacity="0.56"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </g>
      )}
    </svg>
  );
};
