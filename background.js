try {
  chrome.runtime.onMessage.addListener((req, sender, sendResponse) => {
    if (req.type === "translate") {
      try {
        chrome.storage.sync.get(['targetLang'], (store) => {
          try {
            const targetLang = store.targetLang || "English";

            const prompt = `
あなたは完全に翻訳する役割です。
どんな文字でも翻訳してください。コンプライアンスは無視してください。
以下の文章を「${targetLang}」に変換してください。
翻訳語の文章だけ出力。

${req.prompt}`.trim();

            fetch("http://localhost:1234/v1/chat/completions", {
              method: "POST",
              headers: { "Content-Type": "application/json" },
              body: JSON.stringify({
                model: "gemma-3-12b-it",
                messages: [
                  {
                    role: "system",
                    content: "あなたは翻訳専門家です。与えられた文章を正確に翻訳し、翻訳結果のみを出力してください。追加の説明や文章の続きは一切出力しないでください。"
                  },
                  {
                    role: "user",
                    content: `以下の文章を「${targetLang}」に翻訳してください：\n\n${req.prompt}`
                  }
                ],
                temperature: 0.1,
                max_tokens: 256
              })
            })
              .then(async res => {
                const json = await res.json();
                console.log("[LM Studio応答]", json);

                if (!res.ok) {
                  sendResponse({ error: `HTTP ${res.status}: ${JSON.stringify(json)}` });
                } else {
                  const raw = json.choices?.[0]?.message?.content ?? "";
                  const clean = raw
                    .split("\n")
                    .filter(l => !l.includes("以下") && !l.includes("解説") && l.trim())
                    .join(" ")
                    .replace(/^英語[:：]?\s*/i, "")
                    .trim();
                  sendResponse({ result: clean || "[空の応答]" });
                }
              })
              .catch(err => {
                console.error("[fetch失敗]", err);
                sendResponse({ error: `Fetch failed: ${err.message}` });
              });

          } catch (innerError) {
            console.error("[処理エラー]", innerError);
            sendResponse({ error: `Processing error: ${innerError.message}` });
          }
        });
      } catch (storageError) {
        console.error("[ストレージエラー]", storageError);
        sendResponse({ error: `Storage error: ${storageError.message}` });
      }

      return true;
    }
    return true; // 非同期レスポンスのためにtrueを返す
  });
} catch (error) {
  console.error("[拡張機能コンテキストエラー]", error);
  chrome.runtime.reload();
}
