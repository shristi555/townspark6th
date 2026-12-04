import { app } from "@/index";
import { anonymousImageStorage } from "@/storage";
import { afterAll, beforeAll, expect, describe as group, test } from "bun:test";
import { buildFile, buildRequest } from "../utils/utils";

function generateDummyFile(sizeInBytes: number): Uint8Array {
  const buffer = new Uint8Array(sizeInBytes);

  crypto.getRandomValues(buffer);
  return buffer;
}

const dummyFile = new File([generateDummyFile(1024)], "dummy.png", {
  type: "image/png",
});

async function saveDummyFile() {
  return anonymousImageStorage.saveFile(dummyFile, "avatar", "test_dir");
}

group("tests the image storage service", () => {
  test("Should throw an error because the file is not a real image", async () => {
    await expect(saveDummyFile()).rejects.toThrow();
  });

  test("Should save a real image file and return a storage key", async () => {
    const realFile = await buildFile("tests/assets/real_image.png");

    const key = await anonymousImageStorage.saveFile(realFile, "avatar", "test_dir");

    expect(key).toBeDefined();
    expect(key).toStartWith("test_dir/");

    const exists = await anonymousImageStorage.exists(key);
    expect(exists).toBe(true);

    await anonymousImageStorage.removeFile(key);
    const existsAfterDelete = await anonymousImageStorage.exists(key);
    expect(existsAfterDelete).toBe(false);
  });
});

type FileMetadata = {
  size: number;
  contentType: string;
};

group("Tests the media routes for the uploaded files", () => {
  let meta: FileMetadata = {
    size: 0,
    contentType: "",
  };

  let cdnUrl: string;
  let key: string;

  beforeAll(async () => {
    const file = await buildFile("tests/assets/real_image.png");
    key = await anonymousImageStorage.saveFile(file, "avatar", "test_dir"); // the above test makes sure this file is uploadable
    meta.size = file.size;
    meta.contentType = file.type;
  });

  afterAll(async () => {
    await anonymousImageStorage.removeFile(key);
  });

  test("should redirect to the CDN url when accessed via the media route", async () => {
    const request = buildRequest(`/media/public/${key}`, {
      method: "GET",
    });

    const response = await app.handle(request);
    expect(response.status).toBe(307); // redirect becaue we redirect to the CDN

    const location = response.headers.get("location");
    expect(location).toStartWith(process.env.CDN_URL!);
    cdnUrl = location!; // store the CDN url for later use
  });

  test("should return 404 when accessing a non-existent file", async () => {
    const request = buildRequest(`/media/public/non_existent_file.png`, {
      method: "GET",
    });

    const response = await app.handle(request);
    expect(response.status).toBe(404);
  });

  test("the uploaded file should be directly accessible via the CDN url", async () => {
    // fetch the raw content from the CDN URL to compare with the original file
    const cdnResponse = await fetch(cdnUrl);
    expect(cdnResponse.status).toBe(200); // the file must be created in the CDN too
  });

  test("file size of the uploaded file must be less or equal to the original file size", async () => {
    const originalSize = meta.size;

    // fetch the raw content from the CDN URL to compare with the original file
    const cdnResponse = await fetch(cdnUrl);
    expect(cdnResponse.status).toBe(200); // the file must be created in the CDN too

    const cdnContent = await cdnResponse.arrayBuffer();
    const cdnSize = cdnContent.byteLength;

    expect(cdnSize).toBeLessThanOrEqual(originalSize);
  });

  test("content type of the uploaded file must be image/webp", async () => {
    // fetch the raw content from the CDN URL to compare with the original file
    const cdnResponse = await fetch(cdnUrl);
    expect(cdnResponse.status).toBe(200); // the file must be created in the CDN too

    const cdnContentType = cdnResponse.headers.get("content-type");
    expect(cdnContentType).toBe("image/webp"); // the cdn must compress everything to webp
  });
});
