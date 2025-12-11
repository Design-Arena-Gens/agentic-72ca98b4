"use client";

import { FormEvent, useMemo, useState } from "react";

type UploadResponse = {
  seo: {
    title: string;
    description: string;
    hashtags: string[];
    tags: string[];
    thumbnailPrompt: string;
  };
  upload:
    | { status: "uploaded"; videoId: string; publishAt?: string | null }
    | { status: "skipped"; reason: string };
  request: {
    category: string;
    language: string;
    monetization: string;
    scheduleISO: string | null;
  };
};

const categories = [
  { value: "tech", label: "Tech" },
  { value: "vlog", label: "Vlog" },
  { value: "shorts", label: "Shorts" },
  { value: "gaming", label: "Gaming" },
  { value: "tutorial", label: "Tutorial" },
] as const;

const languages = [
  "English",
  "Spanish",
  "Hindi",
  "French",
  "German",
  "Portuguese",
  "Japanese",
  "Korean",
];

export default function Home() {
  const [videoInputType, setVideoInputType] = useState<"upload" | "link">(
    "upload",
  );
  const [videoFile, setVideoFile] = useState<File | null>(null);
  const [videoUrl, setVideoUrl] = useState("");
  const [category, setCategory] = useState<(typeof categories)[number]["value"]>(
    "tech",
  );
  const [language, setLanguage] = useState(languages[0]);
  const [monetization, setMonetization] = useState<"on" | "off">("on");
  const [scheduleAt, setScheduleAt] = useState("");
  const [summary, setSummary] = useState("");

  const [isSubmitting, setIsSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [result, setResult] = useState<UploadResponse | null>(null);

  const scheduleLabel = useMemo(() => {
    if (!result?.request.scheduleISO) return "Immediate publish";
    const date = new Date(result.request.scheduleISO);
    return date.toLocaleString();
  }, [result]);

  const uploadStatusMessage = useMemo(() => {
    if (!result) return "";
    if (result.upload.status === "uploaded") {
      return `Uploaded successfully. Video ID: ${result.upload.videoId}`;
    }
    return `Upload skipped: ${result.upload.reason}`;
  }, [result]);

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    setIsSubmitting(true);
    setError(null);
    setResult(null);

    try {
      const formData = new FormData();
      formData.append("videoInputType", videoInputType);
      formData.append("category", category);
      formData.append("language", language);
      formData.append("monetization", monetization);
      formData.append("summary", summary);
      if (scheduleAt) {
        formData.append("scheduleAt", scheduleAt);
      }

      if (videoInputType === "upload") {
        if (!videoFile) {
          throw new Error("Select a video file before uploading.");
        }
        formData.append("videoFile", videoFile);
      } else {
        if (!videoUrl.trim()) {
          throw new Error("Provide a downloadable video link.");
        }
        formData.append("videoUrl", videoUrl.trim());
      }

      const response = await fetch("/api/upload", {
        method: "POST",
        body: formData,
      });

      const payload = await response.json();

      if (!response.ok) {
        throw new Error(payload?.details?.join?.("\n") ?? payload?.details ?? payload?.error ?? "Upload failed");
      }

      setResult(payload as UploadResponse);
    } catch (err) {
      setError(err instanceof Error ? err.message : "Unexpected error");
    } finally {
      setIsSubmitting(false);
    }
  }

  return (
    <div className="min-h-screen bg-zinc-50 py-10">
      <main className="mx-auto flex w-full max-w-4xl flex-col gap-10 rounded-2xl bg-white p-10 shadow-xl">
        <header className="flex flex-col gap-4">
          <div>
            <p className="text-sm font-semibold text-indigo-600 uppercase tracking-[0.2em]">
              Automated YouTube Uploader
            </p>
            <h1 className="mt-2 text-4xl font-bold text-zinc-900">
              Deploy-ready YouTube Upload Agent
            </h1>
          </div>
          <p className="text-lg text-zinc-600">
            Submit a video file or link, add a summary, and this agent will
            generate optimized metadata, upload to your connected YouTube
            account, and return a complete publication report.
          </p>
        </header>

        <section>
          <form
            onSubmit={handleSubmit}
            className="grid gap-6 md:grid-cols-[1.2fr_1fr]"
          >
            <div className="space-y-6">
              <div className="rounded-xl border border-zinc-200 p-6">
                <h2 className="text-lg font-semibold text-zinc-900">
                  Video Source
                </h2>
                <p className="mt-1 text-sm text-zinc-500">
                  Choose how you want to provide the video.
                </p>

                <div className="mt-4 flex gap-3">
                  <button
                    type="button"
                    onClick={() => setVideoInputType("upload")}
                    className={`flex-1 rounded-lg border px-4 py-2 text-sm font-medium transition ${
                      videoInputType === "upload"
                        ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                        : "border-zinc-200 bg-white text-zinc-600 hover:border-indigo-200"
                    }`}
                  >
                    Upload file
                  </button>
                  <button
                    type="button"
                    onClick={() => setVideoInputType("link")}
                    className={`flex-1 rounded-lg border px-4 py-2 text-sm font-medium transition ${
                      videoInputType === "link"
                        ? "border-indigo-500 bg-indigo-50 text-indigo-700"
                        : "border-zinc-200 bg-white text-zinc-600 hover:border-indigo-200"
                    }`}
                  >
                    Use link
                  </button>
                </div>

                {videoInputType === "upload" ? (
                  <label className="mt-4 flex flex-col items-center justify-center rounded-lg border-2 border-dashed border-zinc-200 px-6 py-12 text-center transition hover:border-indigo-300 hover:bg-indigo-50">
                    <span className="text-sm font-medium text-zinc-700">
                      {videoFile ? videoFile.name : "Drag & drop or select a video"}
                    </span>
                    <span className="mt-2 text-xs text-zinc-500">
                      MP4, MOV or AVI • Max 2GB
                    </span>
                    <input
                      type="file"
                      accept="video/*"
                      className="hidden"
                      onChange={(event) => {
                        const file = event.target.files?.[0];
                        if (file) {
                          setVideoFile(file);
                        }
                      }}
                    />
                  </label>
                ) : (
                  <div className="mt-4">
                    <label className="text-sm font-medium text-zinc-700">
                      Downloadable video URL
                    </label>
                    <input
                      type="url"
                      required
                      value={videoUrl}
                      onChange={(event) => setVideoUrl(event.target.value)}
                      placeholder="https://cdn.example.com/video.mp4"
                      className="mt-2 w-full rounded-lg border border-zinc-200 px-4 py-2 text-sm text-zinc-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                    />
                  </div>
                )}
              </div>

              <div className="rounded-xl border border-zinc-200 p-6">
                <h2 className="text-lg font-semibold text-zinc-900">
                  Video Summary
                </h2>
                <p className="mt-1 text-sm text-zinc-500">
                  Provide a concise overview, timestamps, or bullet points to
                  power the SEO engine.
                </p>
                <textarea
                  required
                  minLength={20}
                  value={summary}
                  onChange={(event) => setSummary(event.target.value)}
                  placeholder="Example: Deep-dive tutorial covering the latest React Patterns, performance optimization tips, and building production-ready hooks..."
                  className="mt-4 h-40 w-full rounded-lg border border-zinc-200 px-4 py-3 text-sm text-zinc-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                />
              </div>
            </div>

            <aside className="space-y-6">
              <div className="rounded-xl border border-zinc-200 p-6">
                <h2 className="text-lg font-semibold text-zinc-900">
                  Publishing Settings
                </h2>
                <div className="mt-4 space-y-4 text-sm">
                  <div>
                    <label className="font-medium text-zinc-700">Category</label>
                    <select
                      value={category}
                      onChange={(event) =>
                        setCategory(event.target.value as (typeof categories)[number]["value"])
                      }
                      className="mt-2 w-full rounded-lg border border-zinc-200 px-3 py-2 text-zinc-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                    >
                      {categories.map((option) => (
                        <option key={option.value} value={option.value}>
                          {option.label}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="font-medium text-zinc-700">Language</label>
                    <select
                      value={language}
                      onChange={(event) => setLanguage(event.target.value)}
                      className="mt-2 w-full rounded-lg border border-zinc-200 px-3 py-2 text-zinc-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                    >
                      {languages.map((option) => (
                        <option key={option} value={option}>
                          {option}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="font-medium text-zinc-700">
                      Monetization
                    </label>
                    <div className="mt-2 flex items-center gap-3">
                      <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-zinc-200 px-3 py-2 hover:border-indigo-300">
                        <input
                          type="radio"
                          name="monetization"
                          value="on"
                          checked={monetization === "on"}
                          onChange={() => setMonetization("on")}
                        />
                        <span>On</span>
                      </label>
                      <label className="flex cursor-pointer items-center gap-2 rounded-lg border border-zinc-200 px-3 py-2 hover:border-indigo-300">
                        <input
                          type="radio"
                          name="monetization"
                          value="off"
                          checked={monetization === "off"}
                          onChange={() => setMonetization("off")}
                        />
                        <span>Off</span>
                      </label>
                    </div>
                  </div>

                  <div>
                    <label className="font-medium text-zinc-700">
                      Schedule (optional)
                    </label>
                    <input
                      type="datetime-local"
                      value={scheduleAt}
                      onChange={(event) => setScheduleAt(event.target.value)}
                      className="mt-2 w-full rounded-lg border border-zinc-200 px-3 py-2 text-zinc-700 outline-none focus:border-indigo-500 focus:ring-2 focus:ring-indigo-200"
                    />
                    <p className="mt-1 text-xs text-zinc-500">
                      Leave empty to publish immediately.
                    </p>
                  </div>
                </div>
              </div>

              <button
                type="submit"
                disabled={isSubmitting}
                className="w-full rounded-lg bg-indigo-600 px-4 py-3 text-sm font-semibold uppercase tracking-[0.2em] text-white transition hover:bg-indigo-500 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {isSubmitting ? "Processing..." : "Upload to YouTube"}
              </button>

              {error && (
                <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
                  {error}
                </div>
              )}
            </aside>
          </form>
        </section>

        {result && (
          <section className="rounded-2xl border border-indigo-100 bg-indigo-50 p-8">
            <h2 className="text-2xl font-semibold text-indigo-900">
              Upload Summary
            </h2>
            <p className="mt-1 text-sm text-indigo-700">{uploadStatusMessage}</p>

            <div className="mt-6 grid gap-6 md:grid-cols-2">
              <div>
                <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-indigo-500">
                  Video Title
                </h3>
                <p className="mt-2 text-lg font-medium text-indigo-950">
                  {result.seo.title}
                </p>
              </div>

              <div>
                <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-indigo-500">
                  Scheduled Publish
                </h3>
                <p className="mt-2 text-lg font-medium text-indigo-950">
                  {scheduleLabel}
                </p>
              </div>

              <div className="md:col-span-2">
                <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-indigo-500">
                  Video Description
                </h3>
                <pre className="mt-2 whitespace-pre-wrap rounded-lg bg-white/70 p-4 text-sm text-indigo-900">
                  {result.seo.description}
                </pre>
              </div>

              <div>
                <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-indigo-500">
                  Tags
                </h3>
                <div className="mt-2 flex flex-wrap gap-2 text-sm text-indigo-900">
                  {result.seo.tags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-white/80 px-3 py-1 font-medium"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div>
                <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-indigo-500">
                  Hashtags
                </h3>
                <div className="mt-2 flex flex-wrap gap-2 text-sm text-indigo-900">
                  {result.seo.hashtags.map((tag) => (
                    <span
                      key={tag}
                      className="rounded-full bg-white/80 px-3 py-1 font-medium"
                    >
                      {tag}
                    </span>
                  ))}
                </div>
              </div>

              <div className="md:col-span-2">
                <h3 className="text-sm font-semibold uppercase tracking-[0.3em] text-indigo-500">
                  Thumbnail Prompt
                </h3>
                <p className="mt-2 rounded-lg bg-white/80 p-4 text-sm text-indigo-900">
                  {result.seo.thumbnailPrompt}
                </p>
              </div>
            </div>
          </section>
        )}
      </main>
    </div>
  );
}
