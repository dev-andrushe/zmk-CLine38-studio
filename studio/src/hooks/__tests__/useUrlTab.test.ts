import { stripBasePath, withBasePath } from "../useUrlTab";

describe("useUrlTab base path helpers", () => {
  describe("stripBasePath", () => {
    it("handles empty base path", () => {
      expect(stripBasePath("/", "")).toBe("/");
      expect(stripBasePath("/keymap", "")).toBe("/keymap");
      expect(stripBasePath("", "")).toBe("/");
    });

    it("strips configured GitHub Pages base path", () => {
      expect(stripBasePath("/zmk-CLine38-studio", "/zmk-CLine38-studio")).toBe(
        "/",
      );
      expect(
        stripBasePath("/zmk-CLine38-studio/", "/zmk-CLine38-studio"),
      ).toBe("/");
      expect(
        stripBasePath("/zmk-CLine38-studio/keymap", "/zmk-CLine38-studio"),
      ).toBe("/keymap");
      expect(
        stripBasePath(
          "/zmk-CLine38-studio/developer-guide/modules/keymap",
          "/zmk-CLine38-studio/",
        ),
      ).toBe("/developer-guide/modules/keymap");
    });

    it("leaves unrelated pathnames intact", () => {
      expect(stripBasePath("/other/keymap", "/zmk-CLine38-studio")).toBe(
        "/other/keymap",
      );
    });
  });

  describe("withBasePath", () => {
    it("handles empty base path", () => {
      expect(withBasePath("/", "")).toBe("/");
      expect(withBasePath("/keymap", "")).toBe("/keymap");
      expect(withBasePath("keymap?a=1#b", "")).toBe("/keymap?a=1#b");
    });

    it("prepends base path and preserves query/hash", () => {
      expect(withBasePath("/", "/zmk-CLine38-studio")).toBe(
        "/zmk-CLine38-studio/",
      );
      expect(withBasePath("/keymap", "/zmk-CLine38-studio")).toBe(
        "/zmk-CLine38-studio/keymap",
      );
      expect(
        withBasePath("/keymap?source=legacy#sharing", "/zmk-CLine38-studio/"),
      ).toBe("/zmk-CLine38-studio/keymap?source=legacy#sharing");
      expect(
        withBasePath("/developer-guide/modules/keymap", "/zmk-CLine38-studio"),
      ).toBe("/zmk-CLine38-studio/developer-guide/modules/keymap");
    });

    it("is idempotent when base path is already present", () => {
      expect(
        withBasePath("/zmk-CLine38-studio/keymap", "/zmk-CLine38-studio"),
      ).toBe("/zmk-CLine38-studio/keymap");
      expect(withBasePath("/zmk-CLine38-studio", "/zmk-CLine38-studio")).toBe(
        "/zmk-CLine38-studio",
      );
    });
  });
});
