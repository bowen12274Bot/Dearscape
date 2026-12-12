# 作品原稿與成品索引

每列相對於 works/<key>/。七件均由同層 work.js 引入 poster.webp、cover.webp、first-frame-wide.webp 及 first-frame-portrait.webp。下表列出其餘正式資產。相同的檔名在各作品中有各自的原圖。

| 作品 | 正式場景 | assets/ 其餘輸出 | 可還原的製作來源 |
|---|---|---|---|
| winter | scene.js；railway、architecture、landscape | viaduct.glb、winter-sky.png | 15bb7de 的 authoring/viaduct.js、check-story.mjs 與 preview，Three-Live 可輸出橋體。 |
| fireworks | scene.js → harbor.js → models/harbor-boat.js、teahouse.js | quayside.webp、teahouse.webp | 3d/fireworks@d21ad10；作者的 check-model、check-architecture、preview、acceptance。Runtime 直接建模。 |
| lantern | scene.js → street.js → models/paper-lantern.js | finishes.webp、lane-foliage.webp、shop-interiors.webp | 3d/lantern@5316b53；原作者 preview、check-model、acceptance。Runtime 直接建模。 |
| candle | scene.js、birthday-letter.js | pedestal.glb、velvet.png | 3d/candle@0aa171f；authoring/pedestal.js、capture.mjs、film.mjs、encode.py 及拆卡檢查。 |
| coast | film.js 選取兩支 MP4 | coast-portrait.mp4、coast-wide.mp4 | 私人 camp-coast 還原樹（04c0e7d 加工作檔）；authoring/lighthouse.js、paint-surfaces.py、film.mjs。Chrome、Vite、FFmpeg／libx264，24 fps。Stage 0 燈塔重建 59 meshes，兩個成片 SHA 已核對，未重編影片。 |
| camp | scene.js、world.js、terrain.js、meteor.glsl | alpine-face.webp、duck-canvas.webp、flame-heat.webp、flap-weave.webp、granite.webp、moon.webp、pine-crown.webp、pine-fan.webp、pine-tip.webp、scree.webp、skyline.json、star-dust.webp | 同一私人還原樹。authoring/materials.py、detail-materials.py、film.mjs、review.mjs 與原場景。來源／輸出對應見備份 author-to-runtime.csv。 |
| case | scene.js、luggage.js、railway.js | album-lining.webp、alpine-postcard.webp、olive-hide.webp、rock-grain.webp、studio-wall.webp、table-grain.webp | 3d/case@c4aa43f；preview.html、postcard.js 及 review/README.md，程式直接生成旅行箱及鐵路。 |

重建驗證分三層。正式程式可由 lockfile 建置，公開契約測試會掛載全部七件。程序模型工廠隨煙火及燈火實際繪製。作者製作鏈只另行驗過海岸燈塔及工具浮標；未重做每件的主圖、貼圖、首鏡或模型成品。各作者使用的 GPU、FFmpeg 與 Python 影像套件精確版本尚待交接。候選版工具版本為 Three.js 0.180.0、Three-Live 1.5.1，依專案 lockfile 安裝。

插畫工作樹 3d592f1 加未提交版本保存在私人 illustration 封存，六套書桌色票核對結果見 Stage 2 交付。外部可編輯插畫／字型母檔、素材作者與逐件再授權證明尚待作者提供。發布隨附 Iansui OFL 與 Three MIT，工具 Skill 自帶 Apache 授權；上述授權不能用來推定插畫或影片的再利用條件。私人備份的 manifest、SHA256SUMS.csv 與 RESTORE.md 由保管人交接。
