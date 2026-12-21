import {
  developerGuideRoutes,
  getDeveloperGuidePageDefinition,
} from "../content/developerGuide";
import type { Language } from "../i18n/translations";

export const SITE_URL = "https://dev-andrushe.github.io/zmk-CLine38-studio";
export const PUBLIC_PAGE_PATHS: readonly string[] = [
  "/",
  ...developerGuideRoutes,
  "/release-notes",
];

const home = {
  en: {
    title: "CLine38 Studio — ZMK Keyboard Keymap & Settings Editor",
    description:
      "Customize your CLine38 ZMK keyboard's keymap, trackball, and Korokoro Kit gestures in your browser with CLine38 Studio. Connect via USB or Bluetooth, or try Demo mode. Additional firmware modules enable advanced settings.",
  },
  ja: {
    title: "CLine38 Studio — CLine38 ZMK キーボード設定エディター",
    description:
      "ブラウザで CLine38 キーボードのキーマップ、トラックボール、ころころKitジェスチャーを変更できる CLine38 Studio。USB・Bluetooth 接続および Demo モードに対応しています。",
  },
  zh: {
    title: "CLine38 Studio — ZMK 键盘键位与设置编辑器",
    description:
      "使用 CLine38 Studio 在浏览器中自定义 CLine38 ZMK 键盘键位、轨迹球和手势设置。通过 USB 或蓝牙连接，或体验演示模式。",
  },
};

const releases = {
  en: {
    title: "Release Notes | CLine38 Studio",
    description:
      "New features, improvements, and fixes in CLine38 Studio, the browser-based ZMK keyboard editor.",
  },
  ja: {
    title: "リリースノート | CLine38 Studio",
    description:
      "CLine38 キーボードをブラウザで設定できる CLine38 Studio の新機能、改善、不具合修正を紹介します。",
  },
  zh: {
    title: "发行说明 | CLine38 Studio",
    description:
      "了解浏览器端 ZMK 键盘编辑器 CLine38 Studio 的新功能、改进和问题修复。",
  },
};

/** Only known public pages get canonical URLs; never include query or hash data. */
export function getPageMetadata(pathname: string, language: Language) {
  const guide = getDeveloperGuidePageDefinition(pathname, language);
  const content = guide
    ? { title: `${guide.title} | CLine38 Studio`, description: guide.description }
    : pathname === "/release-notes"
      ? releases[language]
      : home[language];
  return {
    ...content,
    canonical: PUBLIC_PAGE_PATHS.includes(pathname)
      ? `${SITE_URL}${pathname}`
      : null,
  };
}
