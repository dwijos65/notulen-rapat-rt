export function RTEmblem({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 64 64"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="64" height="64" rx="14" fill="#166534" />
      <rect
        x="2.5"
        y="2.5"
        width="59"
        height="59"
        rx="12"
        stroke="#ECFDF5"
        strokeOpacity="0.22"
        strokeWidth="1.5"
      />
      <path
        d="M13 27.5L32 13L51 27.5"
        stroke="#F7F5EE"
        strokeWidth="4"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <rect x="19" y="27.5" width="26" height="24.5" rx="3.5" fill="#F7F5EE" />
      <line
        x1="24.5"
        y1="34"
        x2="39.5"
        y2="34"
        stroke="#166534"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <line
        x1="24.5"
        y1="39.5"
        x2="39.5"
        y2="39.5"
        stroke="#166534"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <line
        x1="24.5"
        y1="45"
        x2="33.5"
        y2="45"
        stroke="#166534"
        strokeWidth="2.6"
        strokeLinecap="round"
      />
      <circle cx="32" cy="21.5" r="2.6" fill="#FCD34D" />
    </svg>
  );
}
