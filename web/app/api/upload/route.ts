import { NextRequest, NextResponse } from "next/server";
import { z } from "zod";
import { buildSeoPackage } from "@/lib/seo";
import {
  fetchVideoStreamFromUrl,
  uploadToYouTube,
  UploadPayload,
} from "@/lib/youtube";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";
export const maxDuration = 300;

const requestSchema = z.object({
  videoInputType: z.enum(["upload", "link"]),
  category: z.enum(["tech", "vlog", "shorts", "gaming", "tutorial"]),
  language: z.string().min(2).max(40),
  monetization: z.enum(["on", "off"]),
  scheduleAt: z.string().optional(),
  summary: z.string().min(20, "Provide more detail to generate SEO metadata."),
  videoUrl: z.string().url().optional(),
});

function sanitizeSchedule(scheduleAt?: string | null): string | null {
  if (!scheduleAt) return null;
  const trimmed = scheduleAt.trim();
  if (!trimmed) return null;
  const date = new Date(trimmed);
  if (Number.isNaN(date.getTime())) {
    return null;
  }
  return date.toISOString();
}

async function resolveUploadPayload(
  formData: FormData,
  inputType: "upload" | "link",
): Promise<UploadPayload> {
  if (inputType === "upload") {
    const file = formData.get("videoFile");
    if (!(file instanceof File)) {
      throw new Error("Missing uploaded file.");
    }
    const buffer = Buffer.from(await file.arrayBuffer());
    return {
      buffer,
      filename: file.name,
      mimeType: file.type || "video/mp4",
    };
  }

  const urlEntry = formData.get("videoUrl");
  const url = typeof urlEntry === "string" ? urlEntry : undefined;

  if (!url) {
    throw new Error("Video link required.");
  }

  const stream = await fetchVideoStreamFromUrl(url);

  if (!stream) {
    throw new Error("Unable to fetch video from provided link.");
  }

  return {
    externalStream: stream,
    filename: `remote-${Date.now()}.mp4`,
    mimeType: "video/mp4",
  };
}

export async function POST(request: NextRequest) {
  try {
    const formData = await request.formData();

    const rawPayload = {
      videoInputType: formData.get("videoInputType"),
      category: formData.get("category"),
      language: formData.get("language"),
      monetization: formData.get("monetization"),
      scheduleAt: formData.get("scheduleAt"),
      summary: formData.get("summary"),
      videoUrl: formData.get("videoUrl"),
    };

    const parsed = requestSchema.safeParse(rawPayload);

    if (!parsed.success) {
      const issues = parsed.error.issues.map((issue) => issue.message);
      return NextResponse.json(
        { error: "Invalid request", details: issues },
        { status: 400 },
      );
    }

    const scheduleISO = sanitizeSchedule(parsed.data.scheduleAt);

    const seoPackage = buildSeoPackage({
      summary: parsed.data.summary,
      category: parsed.data.category,
      language: parsed.data.language,
      monetization: parsed.data.monetization,
    });

    const uploadPayload = await resolveUploadPayload(
      formData,
      parsed.data.videoInputType,
    );

    const uploadResult = await uploadToYouTube(uploadPayload, {
      title: seoPackage.title,
      description: seoPackage.description,
      tags: seoPackage.tags,
      monetization: parsed.data.monetization,
      scheduleISO,
    });

    return NextResponse.json({
      seo: {
        title: seoPackage.title,
        description: seoPackage.description,
        hashtags: seoPackage.hashtags,
        tags: seoPackage.tags,
        thumbnailPrompt: seoPackage.thumbnailPrompt,
      },
      upload: uploadResult,
      request: {
        category: parsed.data.category,
        language: parsed.data.language,
        monetization: parsed.data.monetization,
        scheduleISO,
      },
    });
  } catch (error) {
    console.error("[upload-error]", error);
    return NextResponse.json(
      {
        error: "Upload failed",
        details:
          error instanceof Error ? error.message : "Unknown error occurred.",
      },
      { status: 500 },
    );
  }
}
