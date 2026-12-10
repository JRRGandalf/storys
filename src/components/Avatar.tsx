import { useSignedUrl } from "../lib/urls";

type Props = {
  path: string | null | undefined;
  name: string;
  size?: number;
  ring?: "story" | "seen" | "none";
};

export function Avatar({ path, name, size = 36, ring = "none" }: Props) {
  const url = useSignedUrl(path);
  const inner = (
    <span className="avatar" style={{ width: size, height: size, fontSize: size * 0.42 }}>
      {url ? <img src={url} alt="" /> : <span>{name.slice(0, 1).toUpperCase()}</span>}
    </span>
  );
  if (ring === "none") return inner;
  return <span className={`avatar-ring ${ring}`}>{inner}</span>;
}
