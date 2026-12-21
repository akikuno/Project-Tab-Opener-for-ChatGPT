# Privacy Policy for Project Tab Opener for ChatGPT

English · [日本語](PRIVACY.ja.md) · [简体中文](PRIVACY.zh-CN.md) · [繁體中文（台灣）](PRIVACY.zh-TW.md) · [한국어](PRIVACY.ko.md)

Updated December 21, 2026 • Developer: akikuno

This unofficial extension lets you open ChatGPT projects and conversations in new tabs.

## What the extension processes and why

- To determine which page to open, the extension processes information about the sidebar item you select in your browser. This includes the title, link, project ID, conversation ID and page structure. If it cannot identify the destination directly, it temporarily uses the title to find a matching item in the new tab.
- **Chrome / Firefox v1.5.0.4** To check whether the page opened correctly, the extension checks the new tab’s URL several times over about 20 seconds. The diagnostic log records the time and type of action, tab number, destination category and whether the paths match, how the destination was identified, the result and the error category. It does not record conversation text, titles, URLs, paths, project IDs or conversation IDs. Earlier versions may log destination paths containing these IDs.
- Browser session storage retains up to 20 of the most recent entries. They are cleared when the browser session ends. You can also remove them by selecting “Clear all” in the extension. The browser manages your regular browsing history separately.

## Data transmission and sharing

The extension connects to ChatGPT to open the pages you request. ChatGPT’s terms govern how that service handles data. The extension does not send data to the developer’s servers or analytics services, sell data or use it for advertising. When you choose to copy a diagnostic entry, the extension writes it to the clipboard without IDs, URLs or timestamps. You decide whether to share it with anyone else.

## Permissions and contact

The extension uses access to chatgpt.com to handle sidebar actions and check destinations. It uses the storage permission to keep diagnostic logs temporarily. For questions, use the developer contact information on the extension’s [Chrome Web Store listing](https://chromewebstore.google.com/detail/project-tab-opener-for-ch/mgmecepkhnpnhmbpkggndphnpmifcmol). Changes will be announced on this page.
