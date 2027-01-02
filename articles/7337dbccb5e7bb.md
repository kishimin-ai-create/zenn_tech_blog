---
title: "Cloudflare WorkersにSPAをデプロイしたら、_redirectsが無限ループと言われた"
emoji: "🔁"
type: "tech"
topics: ["Cloudflare", "CloudflareWorkers", "SPA", "React"]
published: true
---

対象バージョン

- Wrangler：4.177.0

## なぜ調べたか

ReactのSPAをCloudflareにデプロイしたところ、`_redirects` の設定が原因で失敗したためです。

https://github.com/kishimin/pi-lab

## 起きたこと

このアプリは、React Routerで画面を切り替えています。

`/pi-message` のようなURLを直接開くと、その名前のファイルはないので、代わりに `index.html` を返す設定が必要です。

Cloudflare Pagesにデプロイするつもりで、`public/_redirects` に次の1行を書いていました。

```text
/* /index.html 200
```

しかし、ダッシュボードでGitHubのリポジトリを選んで進めると、PagesではなくWorkersのプロジェクトとして作られていました。

デプロイすると、次のエラーになりました。

```text
Invalid _redirects configuration:
Line 1: Infinite loop detected in this rule. This would cause a redirect to strip `.html` or `/index`
and end up triggering this rule again. [code: 100324]
```

## 学んだこと

### _redirectsはWorkersでも使える

Workersでも、`_redirects` と `_headers` は使えます。ファイル自体が使えないわけではありません。

問題になったのは、`/*` を `/index.html` に向けるルールです。

エラーによると、`/index.html` から `.html` や `/index` を取り除くリダイレクトが起き、その先がまた `/*` に一致するため、無限ループと判断されています。

### WorkersではwranglerのSPA設定を使う

Workersでは、ファイルが見つからないときの動作を `not_found_handling` で決めます。

`wrangler.jsonc` を作り、次のように書きました。

```jsonc
{
  "$schema": "./node_modules/wrangler/config-schema.json",
  "name": "pi-lab",
  "compatibility_date": "2026-08-09",
  "assets": {
    "directory": "./dist",
    "not_found_handling": "single-page-application",
  },
}
```

`single-page-application` にすると、一致するファイルがないときに、`index.html` を200で返します。

`_redirects` は削除しました。`_headers` は、そのまま残しています。

### Pagesでも、この1行は要らなかった

Pagesの公式ドキュメントによると、一番上の階層に `404.html` がなければ、見つからないURLには `index.html` が返ります。

つまり、Pagesにデプロイしていたとしても、SPAのために `_redirects` を書く必要はありませんでした。

Workersでは自動で判断されないので、自分で設定します。

| デプロイ先 | SPAの設定                                                |
| ---------- | -------------------------------------------------------- |
| Pages      | `404.html` を置かなければ、`index.html` が返る           |
| Workers    | `not_found_handling` を `single-page-application` にする |

## デプロイ前に確認する方法

### dry-runでは気づけない

`--dry-run` を付けると、実際にはデプロイせずに設定を確認できます。

```bash
npx wrangler deploy --dry-run
```

しかし、問題の `_redirects` を置いたまま実行しても、エラーも警告も出ませんでした。

### wrangler devなら警告が出る

ローカルで動かす `wrangler dev` では、同じルールに警告が出ました。

```bash
npx wrangler dev
```

```text
Parsed 0 valid redirect rules.
Found 1 invalid redirect rule:
Infinite loop detected in this rule and has been ignored.
```

ローカルではルールが無視されるだけなので、サーバーは起動します。トップページは開けますが、`/pi-message` は404になりました。

`_redirects` を消して `not_found_handling` を設定すると、`/pi-message` も200で `index.html` が返りました。

デプロイする前に、`wrangler dev` でトップページ以外のURLも開いておくと気づけます。

## 注意

`single-page-application` にすると、存在しないファイルにも `index.html` が返ります。

`wrangler dev` で、存在しない `/assets/none.js` を開くと、404ではなく、200でHTMLが返りました。

JavaScriptや画像のパスを間違えていても404にならないので、ステータスだけを見ていると気づきにくいです。

## 一言でまとめると

Cloudflare WorkersにSPAをデプロイするときは、`_redirects` に `/* /index.html 200` を書かず、`not_found_handling` を `single-page-application` にします。

## 参考

https://developers.cloudflare.com/workers/static-assets/routing/single-page-application/

https://developers.cloudflare.com/workers/static-assets/migration-guides/migrate-from-pages/

https://developers.cloudflare.com/workers/static-assets/redirects/

https://developers.cloudflare.com/pages/configuration/serving-pages/

https://github.com/kishimin/pi-lab/commit/64d37e93894d1fb3e66b7b234711cc1929a04984
