# Project Tab Opener for ChatGPT

ChatGPTのプロジェクトや会話を別タブで開く非公式のChrome拡張機能です。Ctrl＋クリック、中クリック、Ctrl＋Enterに対応します。Shiftを加えると新しいタブへ移動します。
プロジェクト内の会話では左上のタイトルにフォーカスしてCtrl＋Enter、またはCtrl＋クリックで所属プロジェクトのトップを開けます。入力欄にフォーカス中はショートカットを奪いません。診断ログのHEADER_URLが目印です。

## 配布と更新

mainの拡張機能・配布設定を更新すると、GitHub Actionsがテストを実行し、バージョン番号の末尾に実行番号を付けたZIPを作成します。Actionsのchrome-store成果物を展開し、中のProjectTabOpener.zipを使用してください。初回は[管理画面](https://chrome.google.com/webstore/devconsole)で新しいアイテムを追加し、store/listing.mdと[ポリシー](https://gist.github.com/akikuno/0c4f1801d132ccc70111860720d34989)を使用して一般公開を申請します。

### 初回公開後の設定

1. Google CloudでChrome Web Store APIとIAM Service Account Credentials APIを有効化し、配布専用のサービスアカウントを作成します。Chromeウェブストア管理画面のアカウント設定で連携します。パブリッシャー配下の他のアイテムにもアクセス権が及ぶ点に注意してください。
2. GitHub Actions向けのWorkload Identity Federationを設定します。発行者は https://token.actions.githubusercontent.com 、属性条件は assertion.repository == 'akikuno/project-tab-opener' && assertion.ref == 'refs/heads/main' && assertion.workflow_ref == 'akikuno/project-tab-opener/.github/workflows/store.yml@refs/heads/main' に限定します。専用プールを使い、対象リポジトリにだけこのサービスアカウントのWorkload Identity Userを付与します。
3. [Actions Variables](https://github.com/akikuno/project-tab-opener/settings/variables/actions) に GCP_PROVIDER（projects/番号/locations/global/workloadIdentityPools/プール/providers/プロバイダ）、GCP_SERVICE_ACCOUNT（サービスアカウントのメール）、CWS_PUBLISHER（パブリッシャーID）、CWS_ITEM（32文字の拡張機能ID）を設定します。最後に CWS_ENABLED を true にします。秘密鍵やトークンは不要です。
4. 以降mainへの対象変更はテスト後に既存アイテムの更新審査に自動提出されます。再提出はActionsのRun workflowを使い、新しい実行番号で行います。審査中の競合などで失敗した場合は管理画面を確認してください。停止はCWS_ENABLEDをfalseに変更します。

ローカル検証はbash build.shを実行し、展開したZIPをchrome://extensions/から読み込みます。ストアの自動更新対象はストアからインストールした拡張機能です。

[API仕様](https://developer.chrome.com/docs/webstore/using-api/) · [サービスアカウント](https://developer.chrome.com/docs/webstore/service-accounts)

### Google Cloud Shell用の初期設定スクリプト

新規の専用Google Cloudプロジェクトで、setup-cloud.shを確認してCloud Shellにアップロードし、次を1回実行できます。

```bash
bash setup-cloud.sh YOUR_PROJECT_ID
```

上の手順1・2のうち、API有効化、専用サービスアカウント、専用のWorkload Identityプール、GitHubからの認証条件を作ります。既存のリソースは上書きしません。Chromeウェブストア管理画面のアカウント設定で、出力されたサービスアカウントを登録してください。この連携は同じパブリッシャーの他アイテムにも影響します。すでに別のサービスアカウントを利用中の場合は置き換えず、既存設定を確認してください。出力された2項目とストアの2つのIDを手順3で使います。認証設定の反映には数分かかる場合があります。

### 認証確認と審査待ち

Actions → Chrome Web Store → Run workflowで、既定のチェックをオンにすると、fetchStatusで状態を読むだけで終了します。CWS_ENABLEDを設定する前でも利用できます。初回公開前・審査中・公開待ちのときに更新を送る処理は停止します。公開後に再提出する場合はCWS_ENABLEDをtrueにし、手動実行時のチェックを外してください。保留中の更新は自動再送されません。
