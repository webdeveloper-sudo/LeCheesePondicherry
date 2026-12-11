export type Icon3DName =
  | "bell" | "cart" | "cheese" | "clock" | "envelope" | "error" | "handshake" | "heart" | "home"
  | "hourglass" | "milk" | "mouse" | "package" | "party" | "phone" | "pin" | "receipt"
  | "scroll" | "search" | "snowflake" | "success" | "trophy" | "truck" | "warning";

/** Decorative 3D icon from public/emoji-3d. The text beside it should carry the meaning. */
export default function Icon3D({
  name,
  className = "w-8 h-8",
}: {
  name: Icon3DName;
  className?: string;
}) {
  return (
    <img
      src={`/emoji-3d/${name}.webp`}
      alt=""
      aria-hidden="true"
      draggable={false}
      className={`shrink-0 object-contain ${className}`}
    />
  );
}
