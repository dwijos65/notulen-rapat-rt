export function RTEmblem({ className = 'w-9 h-9' }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 40 40"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      aria-hidden="true"
    >
      <rect width="40" height="40" rx="8" fill="#166534" />
      <path
        d="M20 8L9 16.5V31H16.5V23H23.5V31H31V16.5L20 8Z"
        stroke="#F7F5EE"
        strokeWidth="2"
        strokeLinejoin="round"
      />
      <circle cx="20" cy="16" r="2.2" fill="#ECFDF5" />
    </svg>
  );
}
