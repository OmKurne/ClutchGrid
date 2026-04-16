import { VodReviewSourceType, VodReviewTag } from "@prisma/client";

import {
  createVodReviewSchema,
  parseSaveVodAnnotationFormData,
  parseTimestampInput,
} from "@/features/vod-reviews/domain/review.schemas";

describe("vod review schemas", () => {
  it("parses timestamps from seconds and clock formats", () => {
    expect(parseTimestampInput("84")).toBe(84);
    expect(parseTimestampInput("1:24")).toBe(84);
    expect(parseTimestampInput("1:02:03")).toBe(3723);
    expect(parseTimestampInput("1:99")).toBeNull();
  });

  it("requires either a linked match or a map focus when creating a review", () => {
    const parsed = createVodReviewSchema.safeParse({
      title: "Lotus review",
      matchId: undefined,
      map: undefined,
      sourceType: VodReviewSourceType.EXTERNAL_LINK,
      sourceUrl: "https://example.com/vod",
      durationSeconds: undefined,
    });

    expect(parsed.success).toBe(false);
    expect(parsed.error?.flatten().fieldErrors.map).toEqual([
      "Choose a linked match or provide a map focus.",
    ]);
  });

  it("rejects uploaded asset sessions until the upload pipeline exists", () => {
    const parsed = createVodReviewSchema.safeParse({
      title: "Lotus upload review",
      matchId: "match-1",
      map: undefined,
      sourceType: VodReviewSourceType.UPLOADED_ASSET,
      sourceUrl: undefined,
      durationSeconds: undefined,
    });

    expect(parsed.success).toBe(false);
    expect(parsed.error?.flatten().fieldErrors.sourceType).toEqual([
      "Uploaded assets are not enabled yet. Use an external link for now.",
    ]);
  });

  it("parses annotation form data into stored seconds", () => {
    const formData = new FormData();
    formData.set("reviewId", "review-1");
    formData.set("timestamp", "2:05");
    formData.set("tag", VodReviewTag.COMMS);
    formData.set("note", "Need a clearer rotate call before the utility lands.");

    const parsed = parseSaveVodAnnotationFormData(formData);

    expect(parsed.success).toBe(true);
    if (parsed.success) {
      expect(parsed.data.timestampSeconds).toBe(125);
    }
  });
});
