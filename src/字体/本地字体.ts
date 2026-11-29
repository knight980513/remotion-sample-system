import { continueRender, delayRender, staticFile } from "remotion";

/**
 * 本地字体加载器 —— 取代 @remotion/google-fonts
 *
 * 原因：@remotion/google-fonts 在运行时向 fonts.googleapis.com 拉字体，
 * 网络不通时会等 18 秒然后抛 "Timed out loading Google Font"。
 * 这里改成读 public/fonts 下的本地文件，用 FontFace 加载，
 * 并通过 delayRender 让渲染等字体就绪，行为和 google-fonts 一致。
 */

const 已注册 = new Set<string>();

interface 本地字体选项 {
  /** CSS font-weight，可变字体可写区间，如 "100 900" */
  weight?: string;
  format?: "truetype" | "woff2" | "opentype";
}

export const 本地字体 = (family: string, 文件: string, 选项?: 本地字体选项): string => {
  if (已注册.has(family)) return family;
  已注册.add(family);

  if (typeof document === "undefined" || typeof FontFace === "undefined") return family;

  const handle = delayRender(`本地字体-${family}`);
  const format = 选项?.format ?? "truetype";
  const weight = 选项?.weight ?? "normal";

  try {
    const face = new FontFace(family, `url("${staticFile(文件)}") format("${format}")`, { weight });
    face
      .load()
      .then((loaded) => {
        document.fonts.add(loaded);
        continueRender(handle);
      })
      .catch(() => continueRender(handle));
  } catch {
    continueRender(handle);
  }

  return family;
};
