"use client";

import { useRef, useState } from "react";
import Image from "next/image";
import { useLocale, useTranslations } from "next-intl";
import {
  CalendarDays,
  Camera,
  CircleHelp,
  Eye,
  ImageIcon,
  ImagePlus,
  Images,
  Lightbulb,
  Loader2,
  MapPin,
  Mic2,
  PlayCircle,
  Plus,
  Sparkles,
  Trash2,
  Upload,
  UserRound,
  X,
} from "lucide-react";
import { api, ApiError, upload } from "@/lib/api";
import { cn } from "@/lib/cn";
import { categoryStyle } from "@/lib/event-media";
import { formatEventDate } from "@/lib/format";
import type { OrgEvent } from "@/lib/organizer-events";
import { Field, FormSection, inputCls } from "../form";
import { WizardActions } from "./WizardActions";

const HIGHLIGHTS = ["live_music", "artists", "stage_sound", "food", "vip", "speakers", "networking", "workshops", "family", "parking", "security", "seating"];
const MAX_HIGHLIGHTS = 8;
const MAX_GALLERY = 10;
const MAX_SPEAKERS = 20;
const MAX_FAQS = 15;
const IMAGE_TYPES = ["image/jpeg", "image/png", "image/webp"];
const VIDEO_RE = /^https:\/\/(www\.)?(youtube\.com|youtu\.be|vimeo\.com)\//i;

type Speaker = { key: string; name: string; role: string; role_en: string; photo_path: string | null; photo_url: string | null; busy: boolean };
type Faq = { key: string; question: string; answer: string; question_en: string; answer_en: string; en: boolean };

let uid = 0;
const newKey = () => `m-${++uid}`;

function youtubeId(url: string): string | null {
  const m = url.match(/(?:youtube\.com\/(?:watch\?(?:.*&)?v=|embed\/|shorts\/)|youtu\.be\/)([\w-]{11})/i);
  return m ? m[1]! : null;
}

/** Step 3: poster, gallery and video (uploaded at once), highlights, artists/speakers and FAQ (saved with the step). */
export function StepMedia({
  event,
  onSaved,
  onBack,
}: {
  event: OrgEvent;
  onSaved: (e: OrgEvent, next: boolean) => void;
  onBack: () => void;
}) {
  const t = useTranslations("dashboard.wizard");
  const tm = useTranslations("dashboard.wizard.media");
  const th = useTranslations("event.highlights");
  const locale = useLocale();

  const [video, setVideo] = useState(event.video_url ?? "");
  const [highlights, setHighlights] = useState<string[]>(event.highlights);
  const [speakers, setSpeakers] = useState<Speaker[]>(() =>
    event.speakers.map((s) => ({ key: newKey(), name: s.name, role: s.role ?? "", role_en: s.role_en ?? "", photo_path: s.photo_path, photo_url: s.photo_url, busy: false })),
  );
  const [faqs, setFaqs] = useState<Faq[]>(() =>
    event.faqs.map((f) => ({
      key: newKey(),
      question: f.question,
      answer: f.answer,
      question_en: f.question_en ?? "",
      answer_en: f.answer_en ?? "",
      en: !!(f.question_en || f.answer_en),
    })),
  );
  const [posterBusy, setPosterBusy] = useState(false);
  const [galleryBusy, setGalleryBusy] = useState(0);
  const [mediaError, setMediaError] = useState<{ poster?: string; gallery?: string }>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [busy, setBusy] = useState<"draft" | "next" | null>(null);
  const [notice, setNotice] = useState<{ ok: boolean; text: string } | null>(null);
  const [drag, setDrag] = useState(false);
  const posterInput = useRef<HTMLInputElement>(null);
  const galleryInput = useRef<HTMLInputElement>(null);

  const touched = () => notice && setNotice(null);
  const clearError = (k: string) => errors[k] && setErrors((e) => Object.fromEntries(Object.entries(e).filter(([x]) => x !== k)));

  function checkImage(file: File, maxMb: number): string | null {
    if (!IMAGE_TYPES.includes(file.type)) return tm("posterHint");
    if (file.size > maxMb * 1024 * 1024) return tm("posterHint");
    return null;
  }

  async function uploadPoster(file: File | undefined) {
    if (!file) return;
    const bad = checkImage(file, 5);
    if (bad) return setMediaError((e) => ({ ...e, poster: bad }));
    setMediaError((e) => ({ ...e, poster: undefined }));
    setPosterBusy(true);
    try {
      const res = await upload<{ data: OrgEvent }>(`/organizer/events/${event.id}/poster`, file, { locale });
      onSaved(res.data, false);
    } catch (err) {
      setMediaError((e) => ({ ...e, poster: err instanceof Error ? err.message : tm("posterHint") }));
    } finally {
      setPosterBusy(false);
    }
  }

  async function removePoster() {
    setPosterBusy(true);
    try {
      const res = await api<{ data: OrgEvent }>(`/organizer/events/${event.id}/poster`, { method: "DELETE", locale });
      onSaved(res.data, false);
    } finally {
      setPosterBusy(false);
    }
  }

  async function uploadGallery(files: FileList | null) {
    if (!files?.length) return;
    setMediaError((e) => ({ ...e, gallery: undefined }));
    const room = MAX_GALLERY - event.gallery.length;
    const list = Array.from(files).slice(0, Math.max(0, room));
    for (const file of list) {
      const bad = checkImage(file, 5);
      if (bad) {
        setMediaError((e) => ({ ...e, gallery: bad }));
        continue;
      }
      setGalleryBusy((n) => n + 1);
      try {
        const res = await upload<{ data: OrgEvent }>(`/organizer/events/${event.id}/gallery`, file, { locale });
        onSaved(res.data, false);
      } catch (err) {
        setMediaError((e) => ({ ...e, gallery: err instanceof Error ? err.message : tm("posterHint") }));
      } finally {
        setGalleryBusy((n) => n - 1);
      }
    }
    if (galleryInput.current) galleryInput.current.value = "";
  }

  async function removeGallery(index: number) {
    setGalleryBusy((n) => n + 1);
    try {
      const res = await api<{ data: OrgEvent }>(`/organizer/events/${event.id}/gallery/${index}`, { method: "DELETE", locale });
      onSaved(res.data, false);
    } finally {
      setGalleryBusy((n) => n - 1);
    }
  }

  const setSpeaker = (key: string, patch: Partial<Speaker>) => {
    touched();
    setSpeakers((ss) => ss.map((s) => (s.key === key ? { ...s, ...patch } : s)));
  };

  async function uploadSpeakerPhoto(key: string, file: File | undefined) {
    if (!file) return;
    if (checkImage(file, 3)) return setErrors((e) => ({ ...e, [`${key}-photo`]: tm("posterHint") }));
    clearError(`${key}-photo`);
    setSpeaker(key, { busy: true });
    try {
      const res = await upload<{ data: { path: string; url: string } }>(`/organizer/events/${event.id}/speaker-photo`, file, { locale });
      setSpeaker(key, { photo_path: res.data.path, photo_url: res.data.url, busy: false });
    } catch (err) {
      setSpeaker(key, { busy: false });
      setErrors((e) => ({ ...e, [`${key}-photo`]: err instanceof Error ? err.message : tm("posterHint") }));
    }
  }

  const setFaq = (key: string, patch: Partial<Faq>) => {
    touched();
    setFaqs((fs) => fs.map((f) => (f.key === key ? { ...f, ...patch } : f)));
  };

  function validate(): Record<string, string> {
    const e: Record<string, string> = {};
    if (video.trim() && !VIDEO_RE.test(video.trim())) e.video = tm("videoErr");
    for (const s of speakers) {
      const any = s.name.trim() || s.role.trim() || s.role_en.trim() || s.photo_path;
      if (any && !s.name.trim()) e[`${s.key}-name`] = t("errRequired");
    }
    for (const f of faqs) {
      const any = f.question.trim() || f.answer.trim() || f.question_en.trim() || f.answer_en.trim();
      if (!any) continue;
      if (!f.question.trim()) e[`${f.key}-question`] = t("errRequired");
      if (!f.answer.trim()) e[`${f.key}-answer`] = t("errRequired");
    }
    return e;
  }

  async function save(next: boolean) {
    setNotice(null);
    if (posterBusy || galleryBusy || speakers.some((s) => s.busy)) {
      setNotice({ ok: false, text: tm("pendingUploads") });
      return;
    }
    const e = validate();
    setErrors(e);
    const first = Object.keys(e)[0];
    if (first) {
      setNotice({ ok: false, text: t("fixErrors") });
      window.setTimeout(() => {
        const el = document.getElementById(first);
        el?.scrollIntoView({ behavior: "smooth", block: "center" });
        el?.focus({ preventScroll: true });
      }, 50);
      return;
    }
    setBusy(next ? "next" : "draft");
    const keptSpeakers = speakers.filter((s) => s.name.trim());
    const keptFaqs = faqs.filter((f) => f.question.trim() && f.answer.trim());
    try {
      const res = await api<{ data: OrgEvent }>(`/organizer/events/${event.id}`, {
        method: "PATCH",
        locale,
        body: {
          video_url: video.trim() || null,
          highlights,
          speakers: keptSpeakers.map((s) => ({ name: s.name.trim(), role: s.role.trim() || null, role_en: s.role_en.trim() || null, photo_path: s.photo_path })),
          faqs: keptFaqs.map((f) => ({
            question: f.question.trim(),
            answer: f.answer.trim(),
            question_en: f.en ? f.question_en.trim() || null : null,
            answer_en: f.en ? f.answer_en.trim() || null : null,
          })),
        },
      });
      setSpeakers(keptSpeakers);
      setFaqs(keptFaqs);
      if (!next) setNotice({ ok: true, text: t("saved") });
      onSaved(res.data, next);
    } catch (err) {
      if (err instanceof ApiError && err.errors.video_url) setErrors({ video: tm("videoErr") });
      setNotice({ ok: false, text: err instanceof Error && err.message ? err.message : t("fixErrors") });
    } finally {
      setBusy(null);
    }
  }

  // Preview
  const style = categoryStyle(event.category);
  const title = (locale === "en" && event.title_en) || event.title_fr;
  const yt = youtubeId(video.trim());

  return (
    <form
      noValidate
      onSubmit={(e) => {
        e.preventDefault();
        save(true);
      }}
      className="space-y-6"
    >
      <div className="grid grid-cols-1 gap-6 xl:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0 space-y-6">
          {/* Poster */}
          <FormSection icon={ImageIcon} title={tm("media")} sub={tm("mediaSub")}>
            <p className="mb-2 text-sm font-semibold text-ink-800">
              {tm("poster")} <span className="text-red-600">*</span>
              <span className="ml-2 text-xs font-normal text-ink-500">{tm("posterNeeded")}</span>
            </p>
            <input ref={posterInput} type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} onChange={(e) => uploadPoster(e.target.files?.[0])} />
            {event.poster_url ? (
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-[minmax(0,1.3fr)_minmax(0,1fr)] sm:items-center">
                <div className="relative aspect-[16/9] overflow-hidden rounded-xl bg-ink-100 ring-1 ring-ink-100">
                  <Image src={event.poster_url} alt="" fill sizes="480px" className="object-cover" unoptimized />
                  {posterBusy && (
                    <div className="absolute inset-0 grid place-items-center bg-white/70">
                      <Loader2 className="size-7 animate-spin text-brand-600" aria-hidden />
                    </div>
                  )}
                </div>
                <div>
                  <p className="text-xs text-ink-500">{tm("posterHint")}</p>
                  <div className="mt-3 flex flex-wrap gap-2">
                    <button
                      type="button"
                      disabled={posterBusy}
                      onClick={() => posterInput.current?.click()}
                      className="inline-flex h-10 items-center gap-2 rounded-xl border border-brand-600 px-4 text-sm font-semibold text-brand-700 transition-colors hover:bg-brand-50 disabled:opacity-60"
                    >
                      <Upload className="size-4" aria-hidden />
                      {tm("change")}
                    </button>
                    <button
                      type="button"
                      disabled={posterBusy}
                      onClick={removePoster}
                      className="inline-flex h-10 items-center gap-2 rounded-xl border border-red-300 px-4 text-sm font-semibold text-red-600 transition-colors hover:bg-red-50 disabled:opacity-60"
                    >
                      <Trash2 className="size-4" aria-hidden />
                      {tm("remove")}
                    </button>
                  </div>
                </div>
              </div>
            ) : (
              <button
                type="button"
                onClick={() => posterInput.current?.click()}
                onDragOver={(e) => {
                  e.preventDefault();
                  setDrag(true);
                }}
                onDragLeave={() => setDrag(false)}
                onDrop={(e) => {
                  e.preventDefault();
                  setDrag(false);
                  uploadPoster(e.dataTransfer.files?.[0]);
                }}
                className={cn(
                  "flex w-full flex-col items-center justify-center rounded-2xl border-2 border-dashed px-4 py-10 text-center outline-none transition-colors",
                  drag ? "border-brand-500 bg-brand-50" : mediaError.poster ? "border-red-300 bg-red-50/40" : "border-ink-200 hover:border-brand-300 hover:bg-brand-50/40",
                )}
              >
                {posterBusy ? (
                  <Loader2 className="size-8 animate-spin text-brand-600" aria-hidden />
                ) : (
                  <span className="grid size-14 place-items-center rounded-2xl bg-brand-50 text-brand-600">
                    <ImagePlus className="size-7" aria-hidden />
                  </span>
                )}
                <span className="mt-3 text-sm text-ink-700">
                  {posterBusy ? tm("uploading") : (
                    <>
                      {tm("drop")} <span className="font-semibold text-brand-700 underline underline-offset-2">{tm("browse")}</span>
                    </>
                  )}
                </span>
                <span className="mt-1 text-xs text-ink-500">{tm("posterHint")}</span>
              </button>
            )}
            {mediaError.poster && <p className="mt-2 text-xs font-medium text-red-600">{mediaError.poster}</p>}
          </FormSection>

          {/* Gallery and video */}
          <div className="grid grid-cols-1 gap-6 2xl:grid-cols-2">
            <FormSection
              icon={Images}
              title={tm("gallery")}
              sub={tm("gallerySub")}
              aside={<span className="rounded-full bg-ink-100 px-2.5 py-1 text-xs font-semibold tabular-nums text-ink-600">{event.gallery.length} / {MAX_GALLERY}</span>}
            >
              <input ref={galleryInput} type="file" multiple accept="image/jpeg,image/png,image/webp" className="sr-only" tabIndex={-1} onChange={(e) => uploadGallery(e.target.files)} />
              <ul className="grid grid-cols-3 gap-2.5 sm:grid-cols-4">
                {event.gallery.map((g, i) => (
                  <li key={g.url} className="group relative aspect-square overflow-hidden rounded-xl bg-ink-100">
                    <Image src={g.url} alt="" fill sizes="140px" className="object-cover" unoptimized />
                    <button
                      type="button"
                      onClick={() => removeGallery(g.index)}
                      disabled={galleryBusy > 0}
                      aria-label={tm("removePhoto", { n: i + 1 })}
                      className="absolute right-1.5 top-1.5 grid size-7 place-items-center rounded-full bg-ink-950/70 text-white transition hover:bg-red-600 sm:opacity-0 sm:group-hover:opacity-100 sm:focus-visible:opacity-100"
                    >
                      <X className="size-4" aria-hidden />
                    </button>
                  </li>
                ))}
                {event.gallery.length < MAX_GALLERY && (
                  <li>
                    <button
                      type="button"
                      onClick={() => galleryInput.current?.click()}
                      disabled={galleryBusy > 0}
                      className="flex aspect-square w-full flex-col items-center justify-center gap-1 rounded-xl border-2 border-dashed border-brand-300 text-xs font-semibold text-brand-700 outline-none transition-colors hover:border-brand-500 hover:bg-brand-50 disabled:opacity-70"
                    >
                      {galleryBusy > 0 ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Plus className="size-5" aria-hidden />}
                      {galleryBusy > 0 ? tm("uploading") : tm("addPhotos")}
                    </button>
                  </li>
                )}
              </ul>
              {mediaError.gallery && <p className="mt-2 text-xs font-medium text-red-600">{mediaError.gallery}</p>}
            </FormSection>

            <FormSection icon={PlayCircle} title={tm("video")} sub={tm("videoSub")}>
              <Field id="video" label={tm("video")} optionalLabel={t("optional")} error={errors.video}>
                <input
                  id="video"
                  type="url"
                  inputMode="url"
                  value={video}
                  onChange={(e) => {
                    touched();
                    clearError("video");
                    setVideo(e.target.value);
                  }}
                  placeholder={tm("videoPh")}
                  className={inputCls(!!errors.video)}
                  aria-invalid={!!errors.video || undefined}
                />
              </Field>
              {yt ? (
                <a href={video.trim()} target="_blank" rel="noopener noreferrer" className="relative mt-3 block aspect-video w-full max-w-sm overflow-hidden rounded-xl bg-ink-900">
                  {/* eslint-disable-next-line @next/next/no-img-element */}
                  <img src={`https://i.ytimg.com/vi/${yt}/hqdefault.jpg`} alt="" className="size-full object-cover opacity-90" />
                  <PlayCircle className="absolute inset-0 m-auto size-14 text-white drop-shadow-lg" aria-hidden />
                </a>
              ) : (
                VIDEO_RE.test(video.trim()) && (
                  <p className="mt-3 flex items-center gap-2 rounded-xl bg-brand-50 px-3.5 py-3 text-sm text-brand-800">
                    <PlayCircle className="size-5" aria-hidden />
                    Vimeo
                  </p>
                )
              )}
            </FormSection>
          </div>

          {/* Highlights */}
          <FormSection
            icon={Sparkles}
            title={tm("highlights")}
            sub={tm("highlightsSub", { max: MAX_HIGHLIGHTS })}
            aside={<span className="rounded-full bg-ink-100 px-2.5 py-1 text-xs font-semibold tabular-nums text-ink-600">{highlights.length} / {MAX_HIGHLIGHTS}</span>}
          >
            <ul className="flex flex-wrap gap-2">
              {HIGHLIGHTS.map((h) => {
                const on = highlights.includes(h);
                const full = !on && highlights.length >= MAX_HIGHLIGHTS;
                return (
                  <li key={h}>
                    <button
                      type="button"
                      aria-pressed={on}
                      disabled={full}
                      title={full ? tm("highlightsMax", { max: MAX_HIGHLIGHTS }) : undefined}
                      onClick={() => {
                        touched();
                        setHighlights((hs) => (on ? hs.filter((x) => x !== h) : [...hs, h]));
                      }}
                      className={cn(
                        "inline-flex h-9 items-center gap-1.5 rounded-full border px-3.5 text-sm font-medium outline-none transition-colors",
                        on ? "border-brand-500 bg-brand-600 text-white" : "border-ink-200 bg-white text-ink-700 hover:border-brand-300 hover:text-brand-700",
                        full && "cursor-not-allowed opacity-40",
                      )}
                    >
                      {on && <span aria-hidden>✓</span>}
                      {th(h)}
                    </button>
                  </li>
                );
              })}
            </ul>
          </FormSection>

          {/* Speakers */}
          <FormSection icon={Mic2} title={tm("speakers")} sub={tm("speakersSub")}>
            {speakers.length === 0 && <p className="mb-3 text-sm text-ink-400">{tm("none")}</p>}
            <ul className="space-y-3">
              {speakers.map((s) => (
                <li key={s.key} className="flex flex-col gap-3 rounded-2xl border border-ink-200 p-3.5 sm:flex-row sm:items-start">
                  <label className="group relative grid size-16 shrink-0 cursor-pointer place-items-center overflow-hidden rounded-full bg-brand-50 text-brand-600 ring-1 ring-brand-100" title={s.photo_url ? tm("changePhoto") : tm("addPhoto")}>
                    {s.photo_url ? <Image src={s.photo_url} alt="" fill sizes="64px" className="object-cover" unoptimized /> : <UserRound className="size-7" aria-hidden />}
                    <span className="absolute inset-0 grid place-items-center bg-ink-950/50 text-white opacity-0 transition group-hover:opacity-100">
                      {s.busy ? <Loader2 className="size-5 animate-spin" aria-hidden /> : <Camera className="size-5" aria-hidden />}
                    </span>
                    {s.busy && <span className="absolute inset-0 grid place-items-center bg-white/70"><Loader2 className="size-5 animate-spin text-brand-600" aria-hidden /></span>}
                    <input type="file" accept="image/jpeg,image/png,image/webp" className="sr-only" aria-label={s.photo_url ? tm("changePhoto") : tm("addPhoto")} onChange={(e) => uploadSpeakerPhoto(s.key, e.target.files?.[0])} />
                  </label>
                  <div className="grid min-w-0 flex-1 grid-cols-1 gap-3 sm:grid-cols-3">
                    <Field id={`${s.key}-name`} label={tm("speakerName")} required error={errors[`${s.key}-name`] ?? errors[`${s.key}-photo`]}>
                      <input
                        id={`${s.key}-name`}
                        value={s.name}
                        maxLength={120}
                        onChange={(e) => {
                          clearError(`${s.key}-name`);
                          setSpeaker(s.key, { name: e.target.value });
                        }}
                        className={inputCls(!!errors[`${s.key}-name`])}
                      />
                    </Field>
                    <Field id={`${s.key}-role`} label={tm("speakerRole")} optionalLabel={t("optional")}>
                      <input id={`${s.key}-role`} value={s.role} maxLength={120} placeholder={tm("speakerRolePh")} onChange={(e) => setSpeaker(s.key, { role: e.target.value })} className={inputCls()} />
                    </Field>
                    <Field id={`${s.key}-role_en`} label={tm("speakerRoleEn")} optionalLabel={t("optional")}>
                      <input id={`${s.key}-role_en`} value={s.role_en} maxLength={120} lang="en" onChange={(e) => setSpeaker(s.key, { role_en: e.target.value })} className={inputCls()} />
                    </Field>
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      touched();
                      setSpeakers((ss) => ss.filter((x) => x.key !== s.key));
                    }}
                    aria-label={tm("removeSpeaker")}
                    title={tm("removeSpeaker")}
                    className="grid size-9 shrink-0 place-items-center self-end rounded-lg text-ink-500 outline-none transition-colors hover:bg-red-50 hover:text-red-600 sm:mt-6 sm:self-start"
                  >
                    <Trash2 className="size-4" aria-hidden />
                  </button>
                </li>
              ))}
            </ul>
            <AddButton
              disabled={speakers.length >= MAX_SPEAKERS}
              onClick={() => {
                const key = newKey();
                setSpeakers((ss) => [...ss, { key, name: "", role: "", role_en: "", photo_path: null, photo_url: null, busy: false }]);
                window.setTimeout(() => document.getElementById(`${key}-name`)?.focus(), 50);
              }}
            >
              {tm("addSpeaker")}
            </AddButton>
          </FormSection>

          {/* FAQ */}
          <FormSection icon={CircleHelp} title={tm("faqs")} sub={tm("faqsSub")}>
            {faqs.length === 0 && <p className="mb-3 text-sm text-ink-400">{tm("none")}</p>}
            <ol className="space-y-3">
              {faqs.map((f, i) => (
                <li key={f.key} className="rounded-2xl border border-ink-200 p-3.5 sm:p-4">
                  <div className="mb-3 flex items-center gap-2">
                    <span className="grid size-6 place-items-center rounded-md bg-brand-100 text-xs font-bold text-brand-700">{i + 1}</span>
                    <button
                      type="button"
                      onClick={() => setFaq(f.key, { en: !f.en })}
                      aria-expanded={f.en}
                      className="ml-auto text-xs font-semibold text-brand-700 outline-none hover:text-brand-800"
                    >
                      {f.en ? tm("hideEn") : tm("addEn")}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        touched();
                        setFaqs((fs) => fs.filter((x) => x.key !== f.key));
                      }}
                      aria-label={tm("removeFaq")}
                      title={tm("removeFaq")}
                      className="grid size-8 place-items-center rounded-lg text-ink-500 outline-none transition-colors hover:bg-red-50 hover:text-red-600"
                    >
                      <Trash2 className="size-4" aria-hidden />
                    </button>
                  </div>
                  <div className={cn("grid grid-cols-1 gap-3", f.en && "lg:grid-cols-2")}>
                    <div className="space-y-3">
                      <Field id={`${f.key}-question`} label={tm("question")} required error={errors[`${f.key}-question`]}>
                        <input
                          id={`${f.key}-question`}
                          value={f.question}
                          maxLength={200}
                          onChange={(e) => {
                            clearError(`${f.key}-question`);
                            setFaq(f.key, { question: e.target.value });
                          }}
                          className={inputCls(!!errors[`${f.key}-question`])}
                        />
                      </Field>
                      <Field id={`${f.key}-answer`} label={tm("answer")} required error={errors[`${f.key}-answer`]}>
                        <textarea
                          id={`${f.key}-answer`}
                          value={f.answer}
                          maxLength={1000}
                          rows={3}
                          onChange={(e) => {
                            clearError(`${f.key}-answer`);
                            setFaq(f.key, { answer: e.target.value });
                          }}
                          className={cn(inputCls(!!errors[`${f.key}-answer`]), "h-auto resize-y py-2.5")}
                        />
                      </Field>
                    </div>
                    {f.en && (
                      <div className="space-y-3 rounded-xl bg-ink-50/70 p-3">
                        <Field id={`${f.key}-question_en`} label={tm("questionEn")} optionalLabel={t("optional")}>
                          <input id={`${f.key}-question_en`} lang="en" value={f.question_en} maxLength={200} onChange={(e) => setFaq(f.key, { question_en: e.target.value })} className={inputCls()} />
                        </Field>
                        <Field id={`${f.key}-answer_en`} label={tm("answerEn")} optionalLabel={t("optional")}>
                          <textarea id={`${f.key}-answer_en`} lang="en" value={f.answer_en} maxLength={1000} rows={3} onChange={(e) => setFaq(f.key, { answer_en: e.target.value })} className={cn(inputCls(), "h-auto resize-y py-2.5")} />
                        </Field>
                      </div>
                    )}
                  </div>
                </li>
              ))}
            </ol>
            <AddButton
              disabled={faqs.length >= MAX_FAQS}
              onClick={() => {
                const key = newKey();
                setFaqs((fs) => [...fs, { key, question: "", answer: "", question_en: "", answer_en: "", en: false }]);
                window.setTimeout(() => document.getElementById(`${key}-question`)?.focus(), 50);
              }}
            >
              {tm("addFaq")}
            </AddButton>
          </FormSection>
        </div>

        {/* Live preview and tips */}
        <aside className="min-w-0 space-y-6 xl:sticky xl:top-24 xl:self-start">
          <section className="overflow-hidden rounded-2xl bg-white shadow-sm ring-1 ring-ink-100">
            <div className="px-5 pt-5">
              <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-ink-900">
                <Eye className="size-5 text-brand-600" aria-hidden />
                {tm("preview")}
              </h2>
              <p className="text-xs text-ink-500">{tm("previewSub")}</p>
            </div>
            <div className="p-4">
              <div className="overflow-hidden rounded-xl ring-1 ring-ink-100">
                <div className={cn("relative aspect-[16/9] bg-gradient-to-br", style.bg)}>
                  {event.poster_url ? (
                    <Image src={event.poster_url} alt="" fill sizes="340px" className="object-cover" unoptimized />
                  ) : style.image ? (
                    <Image src={style.image} alt="" fill sizes="340px" className="object-cover opacity-60" />
                  ) : null}
                  <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/10 to-transparent" aria-hidden />
                  <p className="absolute inset-x-3 bottom-2.5 line-clamp-2 font-display text-base font-extrabold leading-tight text-white">{title}</p>
                </div>
                <div className="space-y-1.5 p-3 text-xs text-ink-600">
                  {event.starts_at && (
                    <p className="flex items-center gap-1.5">
                      <CalendarDays className="size-3.5 text-brand-500" aria-hidden />
                      {formatEventDate(event.starts_at, locale)}
                    </p>
                  )}
                  <p className="flex items-center gap-1.5">
                    <MapPin className="size-3.5 text-brand-500" aria-hidden />
                    <span className="truncate">{event.venue_name}</span>
                  </p>
                  <div className="flex flex-wrap gap-1 pt-1.5">
                    {(["about", ...(speakers.some((s) => s.name.trim()) ? ["lineup"] : []), "venue", ...(faqs.some((f) => f.question.trim() && f.answer.trim()) ? ["faq"] : [])] as const).map((k, i) => (
                      <span key={k} className={cn("rounded-full px-2.5 py-1 text-[11px] font-semibold", i === 0 ? "bg-brand-600 text-white" : "bg-ink-100 text-ink-600")}>
                        {tm(`tabs.${k}`)}
                      </span>
                    ))}
                  </div>
                  {highlights.length > 0 && (
                    <ul className="flex flex-wrap gap-1 pt-1">
                      {highlights.slice(0, 4).map((h) => (
                        <li key={h} className="rounded-md bg-brand-50 px-2 py-0.5 text-[11px] text-brand-700">
                          {th(h)}
                        </li>
                      ))}
                      {highlights.length > 4 && <li className="px-1 text-[11px] text-ink-400">+{highlights.length - 4}</li>}
                    </ul>
                  )}
                  {event.gallery.length > 0 && (
                    <div className="grid grid-cols-4 gap-1 pt-1.5">
                      {event.gallery.slice(0, 4).map((g) => (
                        <span key={g.url} className="relative aspect-square overflow-hidden rounded-md bg-ink-100">
                          <Image src={g.url} alt="" fill sizes="70px" className="object-cover" unoptimized />
                        </span>
                      ))}
                    </div>
                  )}
                </div>
              </div>
            </div>
          </section>

          <section className="rounded-2xl bg-brand-50/70 p-5 ring-1 ring-brand-100">
            <h2 className="flex items-center gap-2 font-display text-base font-extrabold text-ink-900">
              <Lightbulb className="size-5 text-amber-500" aria-hidden />
              {t("tips")}
            </h2>
            <ul className="mt-3 space-y-2 text-sm text-ink-700">
              {(tm.raw("tips") as string[]).map((tip) => (
                <li key={tip} className="flex gap-2">
                  <span className="mt-2 size-1.5 shrink-0 rounded-full bg-brand-500" aria-hidden />
                  {tip}
                </li>
              ))}
            </ul>
          </section>
        </aside>
      </div>

      <WizardActions
        onBack={onBack}
        backLabel={t("prev", { step: t("steps.2") })}
        onSaveDraft={() => save(false)}
        nextLabel={t("next", { step: t("steps.4") })}
        busy={busy}
        notice={notice}
      />
    </form>
  );
}

function AddButton({ onClick, disabled, children }: { onClick: () => void; disabled?: boolean; children: React.ReactNode }) {
  return (
    <button
      type="button"
      onClick={onClick}
      disabled={disabled}
      className="mt-3 inline-flex h-11 items-center gap-2 rounded-xl border-2 border-dashed border-brand-300 px-5 text-sm font-semibold text-brand-700 outline-none transition-colors hover:border-brand-500 hover:bg-brand-50 disabled:cursor-not-allowed disabled:opacity-50"
    >
      <Plus className="size-4" aria-hidden />
      {children}
    </button>
  );
}
