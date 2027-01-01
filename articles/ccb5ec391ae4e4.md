---
title: "xUnitのテスト設計をAIに任せるSkillで、コメントだけをやめてSkipにした"
emoji: "📝"
type: "tech"
topics: ["xUnit", "dotnet", "Codex", "テスト"]
published: true
---

## 作ったもの

ASP.NET CoreのxUnitテストを、実装する前に設計するためのSkillです。

テストコードを書かせる前に、どのようなテストが必要かをAIに洗い出させます。

https://github.com/kishimin-ai-create/ai-skills-for-codex/tree/main/skills/xunit-aspnet-core-test-case-design

## なぜ作ったか

「必要なテストを洗い出して」と頼んだだけなのに、AIがテストコードまで書いてしまうのを防ぐためです。

テストコードが混ざると、まだ洗い出しただけなのか、もう実装が終わっているのかが分かりにくくなります。

## 最初はコメントだけにした

最初は、テストファイルに追加できるものを `//` で始まるコメントだけにしました。

`[Fact]` やテストメソッド、クラス、アサーションは書かせません。

```csharp
// TODO(test): PostImages_WhenRequestIsValid_ReturnsPng
// Given: a valid image request
// When: the client posts the request
// Then: the API returns PNG content with the documented metadata
// Level: ASP.NET Core integration
// Priority: High
```

前提、操作、期待結果、テストの層、優先度を書かせることで、後から実装するときに判断をやり直さなくて済むようにしました。

仕様が決まっていないケースは、期待結果を推測させず、何が決まれば書けるのかを `Blocked by` に書かせました。

## コメントだけの良くなかった点

コメントは、テストランナーに認識されません。

`dotnet test` を実行しても、未実装のテストがあることは結果に出ません。別に一覧を管理しないと、書き忘れに気づけない形でした。

かといって、中身がコメントだけのテストメソッドを作ると、何も検証していないのに成功として数えられてしまいます。

## Skipを付けたテストに変えた

そこで、テストメソッドまでは作らせて、`Skip` を付ける形に変えました。

```csharp
public sealed class PostImagesTests
{
    [Fact(Skip = "TODO: Implement from documented test plan.")]
    public void PostImages_WhenRequestIsValid_ReturnsPng()
    {
        // ID: IMAGES-01
        // Source: docs/api/images.md
        // Arrange: a valid image request
        // Act: the client posts the request
        // Assert: the API returns PNG content with the documented metadata
        // Level: ASP.NET Core integration
        // Priority: High
    }
}
```

※ 説明用のサンプルコードです。

`Skip` に理由を書くと、そのテストは実行されず、スキップとして報告されます。

3つの書き方を比べると、次のようになります。

| 書き方                   | テスト結果での扱い |
| ------------------------ | ------------------ |
| コメントだけ             | 出てこない         |
| 中身が空のテストメソッド | 成功になる         |
| `Skip` を付けたテスト    | スキップになる     |

アサーションやテスト用の偽物のオブジェクトは、今も書かせていません。設計だけを任せるという目的は変えていません。

## 工夫した点

### descriptionにも制約を書いた

`SKILL.md` の本文が読まれるのは、そのSkillを使うと決まった後です。

そのため、本文だけでなく `description` にも、スキップしたテストを作ることと、アサーションを書かないことを含めました。

ただし、Codex CLI 0.176.0からは、最初に渡されるSkillの一覧に `description` が含まれないのが標準になりました。`name` だけで用途が伝わるようにするか、使うSkillをプロンプトで指定するほうが確実です。

### コメントの言葉をテストの形に合わせた

最初のコメントだけの例では、`Given`、`When`、`Then` で書かせていました。今は、`Skip` を付けた例のように `Arrange`、`Act`、`Assert` で書かせています。

テストを実装するときの区切りと同じ言葉になるようにしています。

## 注意

スキップしたテストは、成功したテストではありません。Skillでは、実装済みとして数えず、スキップの件数を分けて報告するように指示しています。

また、xUnitのアナライザーには、スキップされたテストを知らせるルール（xUnit1004）があります。スキップは一時的なものとして扱うべきという考え方なので、残したままにせず、実装したら `Skip` を外す必要があります。

## 一言でまとめると

テストの設計だけをAIに任せるときは、コメントだけを残すより、`Skip` を付けたテストにしたほうが、未実装のテストが結果に表れます。

## 参考

https://api.xunit.net/v3/3.0.0/v3.3.0.0-Xunit.FactAttribute.Skip.html

https://xunit.net/xunit.analyzers/rules/xUnit1004

https://learn.chatgpt.com/docs/build-skills

https://github.com/kishimin-ai-create/ai-skills-for-codex/commit/f85d929e7bda68f5068085af745afbbcfc53130f

https://github.com/kishimin-ai-create/ai-skills-for-codex/commit/d76c6ff21fe3f49f73a77ac085c826482741151b

https://github.com/kishimin-ai-create/ai-skills-for-codex/commit/b30b8c2eb87fe211f871080b12d749662333b90e
