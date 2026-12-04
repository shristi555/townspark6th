import { decryptText, encryptText } from "@/lib/encryption";
import { describe as group, test, expect } from "bun:test";

group("Tests encryption logic and uniqueness", () => {
  test("Encrypting the same text twice should yield different results", () => {
    const testText = "Hello, World!";

    const encrypted1 = encryptText(testText);
    const encrypted2 = encryptText(testText);

    expect(encrypted1, "The first encryption result should not be equal to the second").not.toBe(
      encrypted2,
    );
  });

  test("Decrypting should return the original text", () => {
    const testText = "Hello, World!";
    const encrypted = encryptText(testText);
    const decrypted = decryptText(encrypted);

    expect(decrypted, "Decrypted text should match the original text").toBe(testText);
  });
});
