# Disaster Survival 3D

Game 3D sinh tồn battle royale (Three.js r128). Đây là **bản gốc** của file `Disaster Survival 3D.html` được tách ra thành nhiều file, giữ nguyên toàn bộ nội dung cũ (skin 64x64 Minecraft, kiếm Netherite, tháp lobby, thang máy, cửa, vùng cách ly, 19 disaster + 3 special, bot GOAP/A*, recursive AI inspector, coin, HUD...) và chỉ thêm vài thứ nhỏ.

## Cấu trúc file

```
index.html            # markup gốc (HUD, menu, overlay)
css/style.css         # CSS gốc (tách từ thẻ <style>)
js/
  01-platform.js      # phát hiện nền tảng + class SoundEngine
  02-audio-maps.js    # MAPS, DISASTERS, SPECIAL_DISASTERS, TOOLS
  03-setup.js         # storage, Three.js setup, ocean, lobby tower
  04-world-1..3.js    # các hàm dựng nhà, thang máy, vùng cách ly, prop, buildMap
  04-world-expansion.js # 10 map mở rộng + 10 mega-landmark có khu vực đi vào
  05-character.js     # skin 64x64 Minecraft, NAMEMC pool, createCharacter
  06-gameplay.js      # game state, player & bots, pickups/objects
  07-hud.js           # UI helpers, toast, HUD, tool UI
  08-disasters-1..6.js# nổ, meteor, lightning, updateDisaster, bot AI (GOAP/A*), updateBots, cửa/thang máy, updatePlayer, updateHUD
  09-loop.js          # animate / main loop
  10-ai-inspector.js  # recursive AI inspector + input (keyboard, mouse, touch)
  11-upgrades.js      # phần thêm mới (FPS meter, combo, heartbeat, nhạc nền)
```

Script gốc nằm trong một IIFE `(() => { 'use strict'; ... })();`. Khi tách, phần thân được chia theo đúng các mục gốc thành các script cổ điển nạp liên tiếp; toàn bộ tên biến/hàm cấp cao nhất giờ dùng chung phạm vi toàn cục nên mọi hàm gọi nhau như cũ. Nội dung ghép lại giống từng ký tự với bản gốc.

## Phần thêm mới (không xoá gì của bản gốc)

- FPS meter góc dưới trái.
- COMBO: điểm tăng nhanh (coin, hạ bot, pickup...) trong lúc chơi sẽ cộng combo, từ x2 trở lên có thưởng điểm nhỏ.
- Viền đỏ nhịp tim khi HP ≤ 30.
- Nhạc nền synth nhẹ (nút "♪ Music" góc dưới phải hoặc phím M).

## Chơi thử

Mở `index.html` qua web server bất kỳ (cần mạng để tải Three.js r128 và Tailwind từ CDN), hoặc chơi bản online:

https://truonghoangminhduc123-create.github.io/disaster-survival-3d/


## Expansion update

- 10 map mới: Neon Megacity, International Airport, Redstone Canyon, Grand Harbor, Emerald Rainforest, Volcanic Caldera, Industrial Complex, Highland Citadel, Olympic District và Orbital Spaceport.
- Mỗi map có một mega-landmark trung tâm theo chủ đề, cùng bốn công trình phụ có cửa, nội thất, collision và vùng trú ẩn.
- Bổ sung collision bounds cho các công trình hình trụ.
- Dọn material và geometry theo vòng đời map để tránh tích lũy tài nguyên GPU khi đổi map.
- Thêm filmic ACES/sRGB và giới hạn pixel ratio desktop để cân bằng hình ảnh với chi phí render.
