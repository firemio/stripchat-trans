function translateWithLMStudio(text) {
  return new Promise(resolve => {
    try {
      chrome.runtime.sendMessage({ type: "translate", prompt: text }, res => {
        if (chrome.runtime.lastError) {
          console.error("[拡張機能エラー]", chrome.runtime.lastError);
          resolve("[拡張機能エラー - ページをリロードしてください]");
          return;
        }

        if (res?.result) {
          resolve(res.result);
        } else {
          console.error("[翻訳失敗]", res?.error || "No response");
          resolve("[翻訳エラー]");
        }
      });
    } catch (error) {
      console.error("[メッセージ送信エラー]", error);
      resolve("[システムエラー]");
    }
  });
}

function addInlineTranslation(messageNode, translation) {
  const translatedDiv = document.createElement("div");
  translatedDiv.className = "translated-text";
  translatedDiv.textContent = translation;
  translatedDiv.style.background = "#f5f5dc";
  translatedDiv.style.color = "#000";
  translatedDiv.style.fontSize = "12px";
  translatedDiv.style.marginTop = "4px";
  translatedDiv.style.padding = "2px 6px";
  translatedDiv.style.borderLeft = "3px solid #888";
  translatedDiv.style.whiteSpace = "pre-wrap";

  const body = messageNode.querySelector(".message-body");
  if (body && !body.querySelector(".translated-text")) {
    body.appendChild(translatedDiv);
  }
}

function observeMessages() {
  const messages = document.querySelector(".messages");
  if (!messages) {
    // メッセージコンテナが見つからない場合は再試行
    setTimeout(observeMessages, 1000);
    return;
  }

  const observer = new MutationObserver(mutations => {
    for (const mutation of mutations) {
      for (const node of mutation.addedNodes) {
        if (
          node.nodeType === 1 &&
          node.classList.contains("regular-message") &&
          !node.querySelector(".translated-text")
        ) {
          const text = node.innerText.trim();
          if (text.length === 0) continue;

          translateWithLMStudio(text).then(translated => {
            addInlineTranslation(node, translated);
          });
        }
      }
    }
  });

  observer.observe(messages, { childList: true, subtree: true });
  console.log("[翻訳監視開始]");
}

try {
  // DOMContentLoadedイベント後に初期化
  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", observeMessages);
  } else {
    observeMessages();
  }
} catch (error) {
  console.error("[初期化エラー]", error);
}
