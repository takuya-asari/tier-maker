document.addEventListener('DOMContentLoaded', () => {

    const shareText = "一緒にTier表作って遊ぼう！";
    const shareUrl = window.location.href;

    // ==========================================
    // 親ページへ高さを通知する関数
    // ==========================================
    function sendHeightToParent() {
        if (window.parent !== window) {
            const height = document.documentElement.scrollHeight;
            window.parent.postMessage({
                type: 'setTierHeight',
                height: height
            }, '*');
        }
    }

    // 初回読み込み完了時や画像描画後にも高さを送信
    window.addEventListener('load', sendHeightToParent);
    setTimeout(sendHeightToParent, 100);

    // ==========================================
    // 0. 画像データの読み込み ＆ ドラッグ＆ドロップセットアップ
    // ==========================================
    const imagePool = document.getElementById('imagePool');

    function getImagesFromUrlParams() {
        const params = new URLSearchParams(window.location.search);
        
        // 1. 新しい超短縮パラメータ 'd' がある場合（lz-stringによる復元）
        const compressedData = params.get('d');
        if (compressedData) {
            if (typeof LZString !== 'undefined') {
                try {
                    const decompressed = LZString.decompressFromEncodedURIComponent(compressedData);
                    if (decompressed) {
                        const parts = decompressed.split('|');
                        if (parts.length === 4) {
                            const yearMonth = parts[0];
                            const prefix = parts[1];
                            const startNum = parseInt(parts[2], 10);
                            const endNum = parseInt(parts[3], 10);

                            const urls = [];
                            const baseUrl = `http://dropsl-tier.online/wp-content/uploads/${yearMonth}/`;

                            for (let i = startNum; i <= endNum; i++) {
                                const numStr = String(i).padStart(2, '0');
                                urls.push(baseUrl + prefix + numStr + ".png");
                            }
                            if (urls.length > 0) return urls;
                        }

                        // カンマ区切りのフルURLが圧縮されていた場合のフォールバック
                        const urlList = decompressed.split(',').map(url => {
                            if (!url) return null;
                            let trimmed = url.trim();
                            if (!trimmed || trimmed === 'null' || trimmed === 'undefined') return null;
                            if (trimmed.startsWith('/')) {
                                trimmed = window.location.origin + trimmed;
                            }
                            try {
                                return encodeURI(decodeURI(trimmed));
                            } catch (e) {
                                return encodeURI(trimmed);
                            }
                        }).filter(url => url !== null && url.length > 0);

                        if (urlList.length > 0) return urlList;
                    }
                } catch (e) {
                    console.error("解凍に失敗しました:", e);
                }
            }
        }

        // 2. 従来の 'images' パラメータ（互換性用）
        let imagesParam = params.get('images');
        if (imagesParam) {
            try {
                imagesParam = decodeURIComponent(imagesParam);
            } catch (e) {}

            const urlList = imagesParam.split(',').map(url => {
                if (!url) return null;
                let trimmed = url.trim();
                if (!trimmed || trimmed === 'null' || trimmed === 'undefined') return null;

                if (trimmed.startsWith('/')) {
                    trimmed = window.location.origin + trimmed;
                }

                try {
                    return encodeURI(decodeURI(trimmed));
                } catch (e) {
                    return encodeURI(trimmed);
                }
            }).filter(url => url !== null && url.length > 0);

            if (urlList.length > 0) return urlList;
        }

        // 3. URLパラメータが無い、またはすべて失敗した場合のフォールバック（20枚の画像を自動生成）
        const fallbackUrls = [];
        const fallbackBase = "http://dropsl-tier.online/wp-content/uploads/2026/08/";
        for (let i = 1; i <= 20; i++) {
            fallbackUrls.push(fallbackBase + "31-" + String(i).padStart(2, '0') + ".png");
        }
        return fallbackUrls;
    }

    const sampleImages = getImagesFromUrlParams();
    loadImagesToPool(sampleImages);

    function loadImagesToPool(images) {
        if (!imagePool) return;
        imagePool.innerHTML = '';

        images.forEach((src, index) => {
            const img = document.createElement('img');
            img.src = src;
            img.className = 'tier-item-img';
            img.draggable = true;
            img.id = `tier-item-${index}-${Date.now()}`;

            img.addEventListener('dragstart', (e) => {
                e.dataTransfer.setData('text/plain', e.target.id);
            });

            // ★AndroidやPCでの長押し・右クリックメニュー（コンテキストメニュー）をブロック
            img.addEventListener('contextmenu', (e) => {
                e.preventDefault();
            });

            imagePool.appendChild(img);
        });
        
        // 画像読み込み後にも高さを再計算して通知
        setTimeout(sendHeightToParent, 50);
    }

    const dropZones = document.querySelectorAll('.tier-drop-zone, .image-pool');
    dropZones.forEach(zone => {
        zone.addEventListener('dragover', (e) => {
            e.preventDefault();
        });

        zone.addEventListener('drop', (e) => {
            e.preventDefault();
            const imgId = e.dataTransfer.getData('text/plain');
            const draggedImg = document.getElementById(imgId);
            
            if (draggedImg) {
                zone.appendChild(draggedImg);
                // ドラッグ＆ドロップで高さが変わるため親へ通知
                sendHeightToParent();
            }
        });
    });


    // ==========================================
    // 1. LINEで送る
    // ==========================================
    const btnLine = document.getElementById('share-line');
    if (btnLine) {
        btnLine.addEventListener('click', () => {
            const lineUrl = `https://line.me/R/share?text=${encodeURIComponent(shareText + "\n" + shareUrl)}`;
            window.open(lineUrl, '_blank');
        });
    }

    // ==========================================
    // 2. インスタグラム
    // ==========================================
    const btnInsta = document.getElementById('share-insta');
    if (btnInsta) {
        btnInsta.addEventListener('click', async () => {
            try {
                await navigator.clipboard.writeText(shareUrl);
                alert("URLをコピーしたよ！インスタのストーリーズやDMに貼り付けてね！");
            } catch (err) {
                const textarea = document.createElement('textarea');
                textarea.value = shareUrl;
                document.body.appendChild(textarea);
                textarea.select();
                document.execCommand('copy');
                document.body.removeChild(textarea);
                alert("URLをコピーしたよ！インスタのストーリーズやDMに貼り付けてね！");
            }
            
            window.open('https://instagram.com', '_blank');
        });
    }

    // ==========================================
    // 3. X（旧Twitter）で共有
    // ==========================================
    const btnX = document.getElementById('share-x');
    if (btnX) {
        btnX.addEventListener('click', () => {
            const xUrl = `https://x.com/intent/tweet?text=${encodeURIComponent(shareText)}&url=${encodeURIComponent(shareUrl)}`;
            window.open(xUrl, '_blank');
        });
    }

    // ==========================================
    // 4. URLをクリップボードにコピー
    // ==========================================
    const btnCopy = document.getElementById('share-copy');
    if (btnCopy) {
        btnCopy.addEventListener('click', () => {
            navigator.clipboard.writeText(shareUrl).then(() => {
                alert("URLをコピーしたよ！");
            }).catch(err => {
                const textarea = document.createElement('textarea');
                textarea.value = shareUrl;
                document.body.appendChild(textarea);
                textarea.select();
                document.execCommand('copy');
                document.body.removeChild(textarea);
                alert("URLをコピーしたよ！");
            });
        });
    }

    // ==========================================
    // 5. 作ったTier表を画像で保存する（PC・スマホ両対応）
    // ==========================================
    const btnExport = document.getElementById('btn-export');
    if (btnExport) {
        btnExport.addEventListener('click', () => {
            exportTierToImage();
        });
    }

    async function exportTierToImage() {
        const targetElement = document.querySelector('.main-card');
        if (!targetElement || typeof html2canvas === 'undefined') {
            console.error("キャプチャ対象が見つかりません。");
            return;
        }

        try {
            const outerContainer = document.createElement('div');
            outerContainer.style.padding = '32px';
            outerContainer.style.backgroundColor = '#f4f6f8';
            outerContainer.style.borderRadius = '24px';
            outerContainer.style.boxSizing = 'border-box';
            outerContainer.style.position = 'absolute';
            outerContainer.style.top = '-9999px';
            outerContainer.style.left = '-9999px';
            outerContainer.style.width = (targetElement.offsetWidth + 64) + 'px';

            const clone = targetElement.cloneNode(true);
            clone.style.background = '#ffffff';
            clone.style.borderRadius = '20px';
            clone.style.boxShadow = '0 8px 24px rgba(0, 0, 0, 0.06)';
            clone.style.margin = '0';

            outerContainer.appendChild(clone);
            document.body.appendChild(outerContainer);

            const canvas = await html2canvas(outerContainer, {
                scale: 1.5,
                backgroundColor: '#f4f6f8',
                useCORS: true
            });

            document.body.removeChild(outerContainer);

            const dataUrl = canvas.toDataURL('image/png');

            const isMobile = /iPhone|iPad|iPod|Android/i.test(navigator.userAgent);

            if (isMobile) {
                const oldModal = document.getElementById('image-modal');
                if (oldModal) oldModal.remove();

                const modal = document.createElement('div');
                modal.id = 'image-modal';
                modal.style.position = 'fixed';
                modal.style.top = '0';
                modal.style.left = '0';
                modal.style.width = '100vw';
                modal.style.height = '100vh';
                modal.style.backgroundColor = 'rgba(0,0,0,0.85)';
                modal.style.zIndex = '99999';
                modal.style.display = 'flex';
                modal.style.flexDirection = 'column';
                modal.style.alignItems = 'center';
                modal.style.justifyContent = 'center';
                modal.style.padding = '20px';
                modal.style.boxSizing = 'border-box';

                modal.innerHTML = `
                    <p style="color: #fff; margin-bottom: 6px; font-weight: bold; font-size: 14px; text-align: center;">画像を長押しするか、下のボタンから保存してね！</p>
                    <p style="color: #aaa; margin-bottom: 12px; font-size: 11px; text-align: center;">※長押しで保存できない場合は「画像を別タブで開く」をお試しください</p>
                    <img src="${dataUrl}" style="max-width: 90%; max-height: 60vh; border-radius: 12px; box-shadow: 0 4px 12px rgba(0,0,0,0.5); -webkit-touch-callout: default !important; -webkit-user-select: auto !important; user-select: auto !important;">
                    <a href="${dataUrl}" target="_blank" download="tier-list.png" style="margin-top: 15px; padding: 10px 24px; background: #2ed573; color: #fff; text-decoration: none; border-radius: 20px; font-weight: bold; font-size: 14px;">画像を別タブで開く</a>
                    <button id="close-modal-btn" style="margin-top: 10px; padding: 8px 20px; background: #fff; color: #333; border: none; border-radius: 20px; font-weight: bold; cursor: pointer; font-size: 13px;">閉じる</button>
                `;

                document.body.appendChild(modal);

                document.getElementById('close-modal-btn').addEventListener('click', () => {
                    modal.remove();
                });
            } else {
                const link = document.createElement('a');
                link.download = `tier-list_${Date.now()}.png`;
                link.href = dataUrl;
                link.click();
            }

        } catch (error) {
            console.error("画像の保存に失敗しました:", error);
            alert("画像の保存に失敗しちゃいました…");
        }
    }

});