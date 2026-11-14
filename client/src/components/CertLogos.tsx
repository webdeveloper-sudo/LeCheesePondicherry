type LogoProps = { className?: string };

export function FssaiLogo({ className = "w-6 h-6" }: LogoProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={`${className} shrink-0`}
      role="img"
      aria-label="FSSAI certified logo"
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="32" cy="32" r="30" fill="#ffffff" stroke="#1b7a3a" strokeWidth="3" />
      <circle cx="32" cy="32" r="25" fill="none" stroke="#1b7a3a" strokeWidth="1.2" />
      <path d="M14 24 Q32 12 50 24" fill="none" stroke="#f58220" strokeWidth="2.5" strokeLinecap="round" />
      <text x="32" y="38" textAnchor="middle" fontFamily="Arial,Helvetica,sans-serif" fontSize="15" fontWeight="700" fill="#1b7a3a">
        fssai
      </text>
      <text x="32" y="48" textAnchor="middle" fontFamily="Arial,Helvetica,sans-serif" fontSize="6" fontWeight="700" letterSpacing="0.6" fill="#1b7a3a">
        CERTIFIED
      </text>
    </svg>
  );
}

export function HalalLogo({ className = "w-6 h-6" }: LogoProps) {
  return (
    <svg
      viewBox="0 0 64 64"
      className={`${className} shrink-0`}
      role="img"
      aria-label="Halal certified logo"
      xmlns="http://www.w3.org/2000/svg"
    >
      <circle cx="32" cy="32" r="30" fill="#ffffff" stroke="#1b7a3a" strokeWidth="3" />
      <circle cx="32" cy="32" r="25" fill="none" stroke="#1b7a3a" strokeWidth="1.2" />
      <text x="32" y="33" textAnchor="middle" fontFamily="'Noto Naskh Arabic','Amiri','Segoe UI',Arial,sans-serif" fontSize="17" fontWeight="700" fill="#1b7a3a">
        حلال
      </text>
      <text x="32" y="47" textAnchor="middle" fontFamily="Arial,Helvetica,sans-serif" fontSize="9" fontWeight="700" letterSpacing="1" fill="#1b7a3a">
        HALAL
      </text>
    </svg>
  );
}
