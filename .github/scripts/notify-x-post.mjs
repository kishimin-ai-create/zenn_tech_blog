// 標準入力で受け取った記事ごとに、Xの投稿画面を開くリンクをDiscordに送る。
import { readFileSync } from "node:fs";
import { basename } from "node:path";

const { DISCORD_WEBHOOK_URL, ZENN_USERNAME } = process.env;

// Markdownのリンクが途中で切れないように、括弧も変換する。
const encode = (value) =>
  encodeURIComponent(value).replace(/[()]/g, (c) => (c === "(" ? "%28" : "%29"));

const readArticle = (path) => {
  const frontMatter =
    readFileSync(path, "utf8").match(/^---\r?\n([\s\S]*?)\r?\n---/)?.[1] ?? "";
  const field = (name) =>
    frontMatter.match(new RegExp(`^${name}:\\s*(.*?)\\s*$`, "m"))?.[1] ?? "";

  return {
    slug: basename(path, ".md"),
    title: field("title").replace(/^(["'])(.*)\1$/, "$2"),
    published: /^true\b/.test(field("published")),
  };
};

const articles = readFileSync(0, "utf8")
  .split("\n")
  .filter(Boolean)
  .map(readArticle)
  .filter((article) => article.published);

if (articles.length === 0) {
  console.log("公開する新しい記事がないため、何も送りません。");
  process.exit(0);
}

if (!DISCORD_WEBHOOK_URL || !/^[a-z0-9_-]+$/i.test(ZENN_USERNAME ?? "")) {
  console.error(
    "SecretsのDISCORD_WEBHOOK_URLと、VariablesのZENN_USERNAMEを設定してください。",
  );
  process.exit(1);
}

for (const { slug, title } of articles) {
  const articleUrl = `https://zenn.dev/${ZENN_USERNAME}/articles/${slug}`;
  const postUrl = `https://x.com/intent/tweet?text=${encode(title)}&url=${encode(articleUrl)}`;
  const content = [
    `記事をマージしました: ${title}`,
    `記事: <${articleUrl}>`,
    `[Xの投稿画面を開く](<${postUrl}>)`,
    "Zennに表示されるまで少し時間がかかることがあります。記事が開けることを確認してから投稿してください。",
  ].join("\n");

  // 失敗したときにWebhookのURLがログに出ないように、ステータスだけを表示する。
  const response = await fetch(DISCORD_WEBHOOK_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ content, allowed_mentions: { parse: [] } }),
  }).catch(() => null);

  if (!response?.ok) {
    console.error(`Discordに送れませんでした（${response?.status ?? "接続エラー"}）: ${slug}`);
    process.exitCode = 1;
  }
}
