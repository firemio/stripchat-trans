const select = document.getElementById('targetLang');

chrome.storage.sync.get(['targetLang'], (res) => {
  if (res.targetLang) {
    select.value = res.targetLang;
  }
});

select.addEventListener('change', () => {
  chrome.storage.sync.set({ targetLang: select.value });
});