# Project Tab Opener for ChatGPT

[English](README.md) · 日本語 · [简体中文](README.zh-CN.md) · [繁體中文（台灣）](README.zh-TW.md) · [한국어](README.ko.md)

[Chromeウェブストアからインストール](https://chromewebstore.google.com/detail/project-tab-opener-for-ch/mgmecepkhnpnhmbpkggndphnpmifcmol)

Web版ChatGPTで、今の会話を開いたまま、別の会話やプロジェクトを新しいタブで開けるChrome拡張機能です。

![Ctrl＋クリックで別の会話を新しいタブに開く](docs/screenshots/screenshot-ja.png)

## 使い方

[ChatGPT](https://chatgpt.com/)のサイドバーで、開きたいプロジェクト名や会話のタイトルを **Ctrl＋クリック** します。今のタブにとどまるので、複数の会話を続けて開けます。

| 操作 | 今のタブにとどまる | 新しいタブに切り替える |
| --- | --- | --- |
| マウス | Ctrl＋クリック | Ctrl＋Shift＋クリック |
| マウスホイール | ホイールを押す | Shiftを押しながらホイールを押す |
| キーボード | Ctrl＋Enter | Ctrl＋Shift＋Enter |

MacではCtrlの代わりに⌘（Command）を使います。キーボードで操作するときは、Tabキーで開きたい項目にフォーカスを合わせてください。メッセージの入力中はショートカットが無効になります。

### 会話からプロジェクトのトップを開く

プロジェクト内の会話を開いているときは、画面左上のタイトルを **Ctrl＋クリック** すると、そのプロジェクトのトップが別タブで開きます。タイトルにフォーカスを合わせてCtrl＋Enterを押しても開けます。

## 目的のページが開かないとき

拡張機能を追加する前からChatGPTを開いていた場合は、ページを再読み込みしてください。

移動先のリンクが見つからない場合、拡張機能は新しいタブのサイドバーで同じタイトルを探します。自動で開かないときは、サイドバーから目的の項目を選んでください。

## プライバシー

拡張機能はchatgpt.comでのみ動作します。開発者へのデータ送信はありません。

直近20件の操作結果を、Chromeのセッション中だけ診断ログに保存します。会話のタイトルや本文は記録しません。拡張機能のアイコンをクリックするとログを確認でき、「全件削除」で消去できます。

[プライバシーポリシー](https://gist.github.com/akikuno/0c4f1801d132ccc70111860720d34989)
