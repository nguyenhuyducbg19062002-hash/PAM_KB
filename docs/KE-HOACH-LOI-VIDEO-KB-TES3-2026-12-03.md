# Lỗi video KB Tes 3 "The Last Oven on Maple Street" và kế hoạch sửa (03/12/2026)

- **Phim:** 50 video, `C:\Users\admin\Desktop\KB Tes 3\phim`, chạy full từ ý tưởng; thiếu 015, 028, 037, 049.
- **Cách soát:** 5 agent soát song song, đối chiếu từng video với prompt và 28 ảnh tham chiếu.
- **Bạn báo:** phân thân, ảnh đè ảnh, cốc cà phê bay lơ lửng, sai logic thực tế.

## A. Hai lỗi do chính tool (mình làm sót ở lần sửa trước)

| Lỗi | Hậu quả trên video | Nguyên nhân | Đã sửa |
|---|---|---|---|
| **Ghim `renderSeconds` bị bỏ khi nạp** | 40/50 video vẫn render 15 s cho prompt 11–14 s, phần đuôi tự bịa. Đây là nguồn chính của phân thân và ảnh đè ảnh:<br>• cảnh 14, 23, 39: hòa hình chồng lên nhau;<br>• cảnh 33: hai Grant;<br>• cảnh 43: hai Hattie;<br>• cảnh 4: thêm shot sau final hold | `build-input.mjs` chỉ chép 4 trường của ghim. Test cũ dựng input trực tiếp nên không đi qua dòng này | `build-input.mjs` giữ `renderSeconds`. Chạy thật trên phim này: **54/54 segment đúng 4/6/8/10/15 s**. Test mới kiểm chính dòng nạp |
| **STAGING song song làm mất 3 file** | Người nền (phố, quán, hàng người), đồ nằm yên, người đứng cạnh nhau đều không có trong phim, dù Claude đã được dặn ghi | App chỉ gộp `scene-staging.json` và `scene-notes.json`, và dặn worker không sửa file khác | App gộp thêm `prop-persistence.json`, `scene-presence.json`, `background-cast.json`, nhận cả mục một cảnh (`scene`) lẫn nhiều cảnh (`scenes`), bỏ mục trùng (`StagingMergeTest`, 2 test) |

## B. Câu engine tự ghép sai (phần "vị trí / tay cầm" app thêm ngày 02/12)

| Câu sai trong prompt | Video | Đã sửa (`space.mjs`) |
|---|---|---|
| "leaving the frame **at behind the camera**" | 005 (Hattie phân thân), 052, 053 | → "leaving the frame **past the camera**" |
| "walks **from the glass front door to the glass front door**" | 002 | Đi quanh một chỗ thì ghi "walks by X" |
| "Grant **starts with both hands empty**" (thật ra đang cầm điện thoại và tập hồ sơ) | 010 (hai tập hồ sơ, hai khay cốc), 051, 017 | Không khẳng định tay trống nữa, vì engine chỉ biết những đồ nó theo dõi. Ghi "picks up X / puts down X during the shot" |
| "a tray of two cups **on his car roof in one hand**" | 010 (khay trên nóc xe và khay trong tay cùng lúc) | Đồ đang cầm thì bỏ phần chỉ chỗ đặt khỏi tên: `heldName` |

Test không gian 173/173, trong đó 3 kiểm mới (K3).

## C. Gate mới: tên đồ có PROP xuất hiện trong lời cut mà cut không gắn PROP

- **Lỗi:**
  - cốc trắng của Grant thành cốc giấy nâu, hai cốc, cốc biến mất (012–019, 032, 041, 044, 049, 051);
  - bao bột sai hình (038);
  - tập hồ sơ thành cặp da (035);
  - KB test2: chiếc cúp thứ hai.
- Luật PLANS hôm qua đã dặn điều này nhưng vẫn bị bỏ qua, nên giờ chặn bằng code trong `gates.mjs`.
  - Chỉ xét tên hoặc bí danh từ 2 chữ trở lên ("takeaway cup", "flour sack"), không xét chữ lẻ như "cup".
  - Thử trên chính phim này: bắt **30 chỗ**, đúng các cảnh có lỗi, không bắt nhầm.
- Phim mới gặp gate này thì tác giả plan phải gắn PROP, hoặc bỏ tên đồ ra khỏi lời.

## D. Luật PLANS thêm (lỗi do tác giả plan viết)

1. **Khung giữ cuối** phải là trạng thái đứng yên được, không bao giờ là vật đang rơi. Ví dụ 007: bát treo lơ lửng.
2. **Đồ đổi trạng thái** thì ghi trạng thái mới và chỗ cũ giờ trống. Ví dụ 001: nắp quay lại hũ, ổ bánh nhân đôi.
3. **Viết điều nhân vật làm,** không viết "does not drink". Ví dụ 042: viết "không uống" thì model vẫn cho uống.
4. **Phụ kiện chỉ lấy từ ảnh tham chiếu:**
   - 001, 038: Marcus đội mũ len mà kịch bản ghi "chạm vành mũ";
   - 012: thêm chăn đè lên khăn choàng.
5. **Không lấy vật hoặc người ngoài khung làm đích cho cử chỉ.** Ví dụ 045: hai đồng hồ.
6. **Qua vai:**
   - không mở cú qua vai ngay sau shot thấy trọn người đó;
   - không qua vai giữa hai người ngồi cùng hàng;
   - người tiền cảnh không có hành động khác.
   - Ví dụ: 013, 033 (hai Grant), 046 (Dana mang mặt Kayla).
7. **Cảnh đêm** ghi "no daylight anywhere", không nhìn ra hẻm sáng. Ví dụ 027, 029 thành ban ngày.
8. **Hai shot liền nhau** cùng góc, cùng nền mà khác người thì đổi góc. Ví dụ 042: Grant mặc đồng phục Dana.

## E. Không phải lỗi máy, cần bạn biết

- **Hattie, Kayla, Marcus là người da trắng trong ảnh**, trong khi IDEA ghi da đen. Luật "Thị trường Mỹ" của app cố ý đổi vai chính thành người da trắng. Bước Viết đã ghi rõ điểm lệch này ở `characters.md`. IDEA mình viết đã trái luật đó.
- **Giới hạn của model:**
  - chữ trên biển, áo bị méo ("UMLAROE", "MOPEREDY");
  - đồng hồ chạy sai giờ;
  - nhân vật mở mắt khi lẽ ra đang ngủ;
  - nhãn "1984" lan sang hũ khác;
  - chữ "85mm" in lên mặt đồng hồ.

## F. Đã soát, không vỡ chỗ khác

- Engine đạt 25/26 bộ test; `author-brief-test` đã lỗi từ trước, bản chưa sửa cũng lỗi y hệt.
  - space 173, segment-length 59 (thêm kiểm build-input), smoke 538;
  - selftest PASSED.
- App 77/77, gồm R-DEV-1 (đã cập nhật mã băm 6 file engine: run-pipeline, gates, build-input, segment-length-test, space, space-test).
- Đã cài vào app và khởi động lại; file cài khớp bản sửa.
- Chỉ áp dụng cho **phim mới**. Phim KB Tes 3 đã có plan nên không đổi.

## G. Chặn phân thân bằng code (bổ sung 03/12, yêu cầu "xử lý từ code đến logic")

| Ca phân thân | Nguyên nhân | Sửa |
|---|---|---|
| 012 hai bác sĩ, 018 Grant, 038 Marcus, 051 Grant | Người chỉ thấy **một phần** (tay hoặc tay áo trong shot cận, hay người tiền cảnh khi quay qua vai) lại được giao hành động **đi, đứng dậy, ngồi xuống, bước ra, quay mặt về máy**. Model vẽ thêm một người nguyên vẹn để làm hành động đó | Gate mới `splitBodyIssues` (gates.mjs) chặn và yêu cầu tách hành động sang shot riêng có người đó đầy đủ |
| 024, 025 Hattie | Tác giả viết "turning … to face the camera", nhưng engine in thêm "with their back to the camera for the whole shot" | `space.mjs` `turnsOf`: người được tác giả cho xoay trong shot thì engine không in hướng mặt cố định |

Gate `splitBodyIssues` **không** chặn những trường hợp sau:
- bàn tay hoặc vai của người đó cử động ("the hand of X comes to rest");
- người khác đi về phía họ;
- xoay người tại chỗ mà mặt vẫn quay khỏi máy (plan mẫu của sếp, E01-20);
- người ở xa quay lưng được đánh dấu partial;
- động từ nằm trong mệnh đề về người khác ("to see the blazer go out").

Thử trên plan KB Tes 3: gate bắt đúng 4 chỗ (012, 018, 038, 051), đều là cảnh có lỗi trên video, không bắt nhầm.

Test:
- ots-prop-test 40/40 (thêm 15 kiểm S-1);
- space-test 176/176 (thêm 3 kiểm H3b);
- selftest PASSED; app 77/77.

Vẫn chỉ dặn bằng luật PLANS, chưa chặn bằng code:
- quay qua vai hai người ngồi cùng hàng (013);
- vật phản chiếu trên kính (006, 035), đây là lỗi của model.
