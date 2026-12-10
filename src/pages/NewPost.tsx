import { useEffect, useRef, useState, type ChangeEvent } from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import { CalendarIcon, CameraIcon, GalleryIcon, PinIcon } from "../components/Icons";
import { useI18n } from "../lib/i18n";
import { makeThumb, readTakenDate, resizeImage, toISODate } from "../lib/image";
import { useSession } from "../lib/session";
import { BUCKET, supabase } from "../lib/supabase";

function uuid() {
  if (crypto.randomUUID) return crypto.randomUUID();
  const b = crypto.getRandomValues(new Uint8Array(16));
  b[6] = (b[6] & 0x0f) | 0x40;
  b[8] = (b[8] & 0x3f) | 0x80;
  const h = Array.from(b, (x) => x.toString(16).padStart(2, "0")).join("");
  return `${h.slice(0, 8)}-${h.slice(8, 12)}-${h.slice(12, 16)}-${h.slice(16, 20)}-${h.slice(20)}`;
}

export function NewPost() {
  const { t } = useI18n();
  const { me } = useSession();
  const navigate = useNavigate();
  const [params] = useSearchParams();

  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [caption, setCaption] = useState("");
  const [location, setLocation] = useState("");
  const [takenAt, setTakenAt] = useState(toISODate(new Date()));
  const [kind, setKind] = useState<"post" | "story">(params.get("kind") === "story" ? "story" : "post");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(false);

  const cameraRef = useRef<HTMLInputElement>(null);
  const galleryRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  async function onPick(e: ChangeEvent<HTMLInputElement>) {
    const f = e.target.files?.[0];
    e.target.value = "";
    if (!f) return;
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setError(false);
    const exifDate = await readTakenDate(f);
    setTakenAt(exifDate ?? toISODate(new Date()));
  }

  async function submit() {
    if (!file || !me || busy) return;
    setBusy(true);
    setError(false);
    const id = uuid();
    const imagePath = `${me.id}/${id}.jpg`;
    const thumbPath = `${me.id}/${id}_t.jpg`;
    const bucket = supabase.storage.from(BUCKET);
    try {
      const [full, thumb] = await Promise.all([resizeImage(file, 1440), makeThumb(file)]);
      const up1 = await bucket.upload(imagePath, full, { contentType: "image/jpeg", cacheControl: "31536000" });
      if (up1.error) throw up1.error;
      const up2 = await bucket.upload(thumbPath, thumb, { contentType: "image/jpeg", cacheControl: "31536000" });
      if (up2.error) throw up2.error;
      const { error: dbErr } = await supabase.from("posts").insert({
        id,
        user_id: me.id,
        kind,
        image_path: imagePath,
        thumb_path: thumbPath,
        caption: caption.trim() || null,
        location: location.trim() || null,
        taken_at: takenAt || null,
      });
      if (dbErr) throw dbErr;
      navigate("/", { replace: true });
    } catch {
      await bucket.remove([imagePath, thumbPath]).catch(() => {});
      setError(true);
      setBusy(false);
    }
  }

  return (
    <div className="page new-post">
      <header className="topbar">
        <button className="link-btn" onClick={() => navigate(-1)} disabled={busy}>
          {t("cancel")}
        </button>
        <h1 className="title">{t("newPost")}</h1>
        <button className="link-btn strong" onClick={submit} disabled={!file || busy}>
          {busy ? t("uploading") : t("share")}
        </button>
      </header>

      <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={onPick} />
      <input ref={galleryRef} type="file" accept="image/*" hidden onChange={onPick} />

      <div className="picker" onClick={() => !file && galleryRef.current?.click()}>
        {preview ? <img src={preview} alt="" /> : <span className="muted">{t("pickPhoto")}</span>}
      </div>

      <div className="row gap pad">
        <button className="btn grow" onClick={() => cameraRef.current?.click()} disabled={busy}>
          <CameraIcon size={18} /> {t("camera")}
        </button>
        <button className="btn grow" onClick={() => galleryRef.current?.click()} disabled={busy}>
          <GalleryIcon size={18} /> {t("gallery")}
        </button>
      </div>

      <div className="form pad">
        <textarea
          dir="auto"
          rows={3}
          maxLength={2000}
          placeholder={t("caption")}
          value={caption}
          onChange={(e) => setCaption(e.target.value)}
        />

        <label className="field-row">
          <PinIcon size={18} />
          <input
            dir="auto"
            maxLength={120}
            placeholder={t("locationPh")}
            aria-label={t("location")}
            value={location}
            onChange={(e) => setLocation(e.target.value)}
          />
        </label>

        <label className="field-row">
          <CalendarIcon size={18} />
          <input
            type="date"
            aria-label={t("date")}
            value={takenAt}
            max={toISODate(new Date())}
            onChange={(e) => setTakenAt(e.target.value)}
          />
        </label>

        <div className="muted small">{t("shareAs")}</div>
        <div className="segmented">
          <button className={kind === "post" ? "on" : ""} onClick={() => setKind("post")}>
            {t("post")}
          </button>
          <button className={kind === "story" ? "on" : ""} onClick={() => setKind("story")}>
            {t("story")}
          </button>
        </div>

        {error && <p className="error">{t("uploadFailed")}</p>}
      </div>
    </div>
  );
}
