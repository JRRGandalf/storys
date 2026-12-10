import { useState } from "react";
import { useSignedUrl } from "../lib/urls";

export function SignedImg({ path, className }: { path: string; className?: string }) {
  const url = useSignedUrl(path);
  const [loaded, setLoaded] = useState(false);
  return (
    <div className={`img-wrap ${className ?? ""} ${loaded ? "loaded" : ""}`}>
      {url && <img src={url} alt="" loading="lazy" decoding="async" onLoad={() => setLoaded(true)} />}
    </div>
  );
}
