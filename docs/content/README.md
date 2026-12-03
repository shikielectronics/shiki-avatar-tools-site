# ガイド原稿

公開ページの本文は docs/content の Markdown から生成します。見出しの固定IDはページ内目次と揃えてください。原稿を変更したらリポジトリルートで次のコマンドを実行し、変更された HTML も含めて保存します。

    python -m pip install -r scripts/requirements.txt
    python scripts/build_guides.py

配信先には生成した HTML を配置します。閲覧時の Markdown 処理や追加の通信は不要です。
