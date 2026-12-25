# İstanbul semtleri haritası

Üç boyutlu, kaydırmalı İstanbul haritası: 1,17 milyon bina gerçek konumunda ve kabarık; çatılar ve zemin uydu fotoğrafı kaplı. 39 ilçe, semtler, mahalleler. Alttaki şerit güneşi, dolayısıyla gölgeleri hareket ettirir.

Çift tıklamayla açılan sürüm: `python3 paketle.py` bir üst klasöre `istanbul-3b.zip` yazar; zip'i açıp `index.html`'e çift tıklayın (internet gerekir).

Çalıştırmak için (dosyayı çift tıklamak yetmez, bir sunucu gerekir):

    cd istanbul-semt-haritasi && python3 -m http.server 8000

Sonra tarayıcıda http://localhost:8000 adresini açın.

| Dosya | İçerik |
|---|---|
| `harita.js`, `harita.css` | Harita, ışık, arama, Boğaz uçuşu. Renkler `harita.js` içindeki `PAL` tablosunda |
| `bina.js` | Bina motoru: çatı, cephe, kubbe, ağaç ve gölgeler (MapLibre özel katmanı, WebGL2) |
| `simge.js` | 100 imza yapının elle yazılmış 3B modelleri (`SIMGE`) ve onları kuran küçük geometri takımı |
| `simge-yer.js` | Bu yapıların yeri, yönü, adı, tarihi ve altından kaldırılan düz binaların sınırları |
| `k/`, `dizin.json` | `[anahtar, base64]` satırları: `v/` vektör (MVT), `d/` yükseklik (terrarium), `b/` yapı yoğunluğu |
| `t/` | Uydu karoları (2048 px WebP) |
| `cevre.json` | Deniz derinliği basamakları ve çevre |
| `semtler.json` | `[ad, ilçe, tür, öncelik, boylam, enlem, sınırı var mı]`; tür: s semt, m mahalle, k köy, h havalimanı |
| `kesit.json` | Aynı sırayla `[rakım, denize uzaklık, 500 m içindeki bina, 8 km'lik batı-doğu kesiti]`, denizde -1 |
| `ilceler.json`, `mahalle.json` | Sınırlar. `mahalle.json` ve `kesit.json`, `semtler.json` sırasını kullanır; sırayı değiştirmeyin |
| `motor/`, `yazi/` | MapLibre GL JS 5.24.2, earcut 3.0.2, Mona Sans |

Kaynaklar: © OpenStreetMap katkıcıları (ODbL) ve Overture Maps 2026-12-16; Terrain Tiles (SRTM, ETOPO1 ve ötekiler); değiştirilmiş Copernicus Sentinel verisi (27 Temmuz 2026); merkezdeki semt konumları Ahmet Kargın'ın (@haritaverii) haritasından.

Yakın plan fotoğraflar Esri World Imagery'den canlı gelir (Esri, Vantor, Earthstar Geographics); paketlenemez, çoğaltılamaz. Dış siteye izin verilmeyen yerde sayfa `t/` içindeki Sentinel-2 görüntüsüne döner. Bina yükseklikleri: OSM'de bilinenler; ötekiler GlobalBuildingAtlas tahmini (TUM, CC BY-NC 4.0, yalnızca ticari olmayan kullanım), 81 bin bilinen binaya göre düzeltildi. Pencere ve cephe renkleri temsilidir. Ağaçlar fotoğraftaki koyu yeşilden türetilir; binalar her karoda fotoğrafa otomatik hizalanır (`align`). Köprüler `BR` tablosundaki ölçülerle yaklaşık çizilir.

## 100 imza yapı

Aramanın altındaki **100 imza yapı** düğmesi listeyi açar, `#yapi-galata` gibi bir adres doğrudan yapıya götürür. Planlar OpenStreetMap ve Overture Maps izdüşümlerinden, yükseklikler yayımlanmış ölçülerden alındı; biçimler uydu görüntüsü ve fotoğraflara bakılarak kodlandı. Küçük süslemeler sadeleştirildi, ölçüsü yayımlanmamış yerler yaklaşıktır.

## Telefon ve yayın

Harita hesabın GitHub Pages sitesinde `istanbul/` klasöründen sunulur (`simseky900-jpg.github.io` deposu, `main` dalı); bu klasördeki dosyalar oraya aynen kopyalanır.
Telefonda görüntü dururken tam çözünürlükte çizilir; hareket ederken `LEVEL` tablosu cihazın hızına göre çözünürlüğü, ağaçları ve uzak binaları ayarlar. Tarayıcı grafik belleğini geri alırsa sayfa aynı görünümle yeniden açılır.
