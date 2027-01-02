# Sổ lỗi

Mỗi lỗi một dòng: ngày · phần app · đã sửa gì · test giữ. Kho này công khai: lỗi bảo mật chỉ ghi phần đã sửa, không ghi cách khai thác.

| Ngày | Phần | Đã sửa | Test giữ |
|---|---|---|---|
| 02/01/2027 | Cổng đăng nhập | So đường dẫn đã chuẩn hóa, chỉ mở theo danh sách, còn lại đóng | `ApiGateTest` |
| 02/01/2027 | Cổng đăng nhập | Chỉ nhận lời gọi có Host / Origin của chính app; dev server Vite đổi Origin của trang nó phục vụ | `ApiGateTest` |
| 02/01/2027 | Giấy phép | Chỉ nhận giấy phép đúng chữ ký; chỉ bỏ phiên khi máy chủ quản lý từ chối rõ ràng, trang lỗi không làm mất giấy phép offline | `LicenseClientTest` |
| 02/01/2027 | Tác vụ nền | Dừng / tắt app tắt cả tiến trình con đã mồ côi, chờ việc lưu xong trạng thái, việc dở thành tạm dừng | `JobStopTest` |
| 02/01/2027 | Lưu trạng thái | File trạng thái JSON ghi qua file tạm rồi đổi tên, tắt app giữa lúc ghi không làm hỏng dự án | `SafeSaveTest` |
| 02/01/2027 | Mất quyền / mất mạng | Backend tự kiểm lại quyền và mạng, khóa ngay khi bị thu quyền, việc chờ chạy ngầm tối đa 5 phút rồi tắt app; mất mạng liên tục 5 phút cũng tắt | `AccessGuardTest`, `LicenseServiceTest` |
| 02/01/2027 | Màn đăng nhập | Luôn hiện lý do phải đăng nhập lại và đồng hồ đếm giờ; thêm nút Đăng xuất | `LicenseServiceTest` (nội dung), chạy app thật (giao diện) |
| 02/01/2027 | Cài đặt | Ghim kho cập nhật; đường dẫn Claude chỉ nhận claude.exe có chữ ký của Anthropic; file cài đặt của bản cũ vẫn đọc được | `TrustedSourcesTest` |
| 02/01/2027 | Luồng kịch bản | Claude trong engine chỉ chạy đúng các script kiểm và chỉ ghi các file mình soạn, thay cho quyền chạy mọi lệnh node | `AgentRulesTest`, `ProjectRulesTest` R-DEV-13 |
| 02/01/2027 | Cập nhật / gỡ app | Gỡ và cập nhật không xóa phim; giữ bản cũ tới khi bản mới chạy được, hỏng thì trả lại; thư mục cài có dấu nháy, ngoặc vuông vẫn đúng | `UpdateScriptTest` |
| 02/01/2027 | Gỡ app | Cập nhật từ bản cũ rồi gỡ vẫn giữ phim: sổ gỡ của bản cũ bị thay chứ không nối thêm | `UpdateScriptTest` + bộ cài giả cũ → mới → gỡ |
| 02/01/2027 | Cập nhật app | Mất điện ở bất kỳ bước nào của lúc thay bản cũng không mất file; bản mới phải đủ file theo danh sách mới bỏ bản cũ | `UpdateScriptTest` |
| 02/01/2027 | Bộ cài | Thư mục cài có nháy cong vẫn tắt được app đang chạy; lần cài đầu hỏng không báo nhầm là đã trả bản cũ | `UpdateScriptTest`, bộ cài giả |
| 02/01/2027 | Luồng kịch bản | File plan / spec Claude viết chỉ được chạy như dữ liệu, kể cả khi engine tự nạp và ở tiến trình node con (trước đó mới thu hẹp, chưa kín) | `NodeGuardTest` |
| 02/01/2027 | Luồng kịch bản | Lệnh node Claude gọi không đọc ngoài engine, không ghi ngoài thư mục làm việc, không mở tiến trình khác, dù truyền tham số gì | `NodeGuardTest` |
| 02/01/2027 | Luồng kịch bản | Claude trong engine không đọc được dữ liệu app và các khóa đăng nhập | `AgentRulesTest` |
| 02/01/2027 | Cài đặt | Thư mục bộ làm prompt không trỏ sang nơi khác được; giá trị cũ vẫn dùng, trừ đường dẫn mạng | `TrustedSourcesTest` |
| 02/01/2027 | Giấy phép | Giấy phép đã hết hạn (theo giờ máy chủ) không được nhận là quyền mới, phiên vẫn giữ | `LicenseClientTest` |
| 02/01/2027 | Giấy phép | Đăng xuất xóa phiên trên máy trước rồi mới báo máy chủ | `LicenseClientTest` |
| 02/01/2027 | Mất quyền / mất mạng | Đăng nhập lại đúng giây hết giờ sau khi đăng xuất thì việc không bị dừng oan | `LicenseServiceTest` |
| 02/01/2027 | Tác vụ nền | Khi app đang dừng mọi việc, dự án chờ trong hàng không nhảy vào chạy | `JobQueueTest` |
| 02/01/2027 | Lưu trạng thái | File đang bị chương trình khác giữ thì chờ rồi lưu lại; kịch bản cũng ghi qua file tạm; file tạm sót được dọn khi mở app | `SafeSaveTest` |
| 02/01/2027 | Tác vụ nền | Lần chạy gần nhất ghi trên đĩa: mở lại app (kể cả sau mất điện) vẫn thấy việc dở tạm dừng và nút Chạy tiếp | `KeepWorkTest` |
| 02/01/2027 | Mất quyền / mất mạng | Mở lại app thì nói lần trước tự tắt vì sao (một lần) | `LicenseServiceTest` |
| 02/01/2027 | Mất quyền / mất mạng | Hỏi lại máy chủ quản lý mỗi 2 phút, cùng nhịp Studio Tool | `LicenseServiceTest` |
| 02/01/2027 | Giấy phép | Lỗi đăng nhập không in địa chỉ máy chủ hay mã HTTP | `LicenseClientTest` |
| 02/01/2027 | Cài đặt | Đường dẫn Claude không tồn tại thì báo đúng là không thấy file | `KeepWorkTest` |
| 02/01/2027 | Giao diện | Chữ đang gõ chưa lưu (IDEA, kịch bản, nhân vật, quy chuẩn, ghi chú, trả lời Claude) được giữ thành bản nháp, không đè bản đã lưu mới hơn; vào lại đúng dự án đang mở | `KeepWorkTest`, `ApiGateTest` |
| 02/01/2027 | Giao diện | Lượt gợi ý / cải biên IDEA là việc nền: được đếm khi đăng xuất, kết quả về lúc đang khóa vẫn còn | `KeepWorkTest` |
| 02/01/2027 | Giao diện | App đã tắt mà trang còn mở thì báo mở lại app, không hiện "Network Error" | chạy tay |
| 02/01/2027 | Giao diện | Màn đăng nhập cuộn được ở cửa sổ thấp; băng mất mạng không che nút; nói rõ vì sao nút đổi mật khẩu mờ | chạy tay |
| 02/01/2027 | Cài đặt | Bấm Lưu thì hiện đang lưu và khóa nút | chạy tay |
| 02/01/2027 | Tác vụ nền | CHƯA SỬA: tiến trình con tách khỏi cha trong giây đầu tiên có thể không bị tắt theo khi dừng việc | chưa có |
| 02/01/2027 | Omni | Thợ viết plan / vị trí chạy song song tự kiểm được trong bản sao riêng; mã trong bản sao phải giống hệt mã engine | `AuthorCopyTest` |
| 02/01/2027 | Omni | Script Claude gọi chỉ ghi được các thư mục kết quả; gốc engine do app truyền, không tự dò | `AuthorCopyTest`, `NodeGuardTest` |
| 02/01/2027 | Omni | Plan có export tên "then" bị từ chối, nêu tên file, không treo lệnh | `NodeGuardTest` |
| 02/01/2027 | Giấy phép | Chỉ các mã thu quyền đã biết mới bỏ phiên, mã lạ coi như chưa hỏi được máy chủ | `LicenseClientTest` |
| 02/01/2027 | Cập nhật app | Trả bản cũ về thì bỏ cả mã chỉ bản mới có, không đụng phim | `UpdateScriptTest` |
| 02/01/2027 | Giao diện | Bản nháp có trần tổng mỗi dự án, không nhận giờ ở tương lai; không giữ được thì báo, không báo xong | `KeepWorkTest` |
| 02/01/2027 | Giấy phép | CHƯA SỬA, chờ đợt máy chủ: giờ máy chủ trong câu trả lời chưa được ký | chưa có |
| 02/01/2027 | Giao diện | Bản nháp: bấm Đăng xuất rồi Hủy vẫn giữ nháp tiếp; chỉ báo đã giữ khi server xác nhận đúng bản mới nhất | `frontend/test/draftQueue.test.js` |
| 02/01/2027 | Giao diện | Việc nền xong không dựng lại ô đang gõ; trả lời Claude gõ dở còn nguyên sau khi chạy tiếp | chạy app thật |
| 02/01/2027 | Giao diện | Chữ bị "Dùng IDEA này" thay, hay gõ ở hai cửa sổ, đều giữ lại được cả hai bản | `KeepWorkTest` |
| 02/01/2027 | Claude (API key) | Đọc / ghi file tính theo đường dẫn thật: liên kết trong thư mục phim không dẫn ra ngoài | `AuthorCopyTest` |
| 02/01/2027 | Omni | Mọi lệnh Claude được gọi chạy như khi không có rào; build đầy đủ chỉ app chạy; mã bản sao nạp đúng nội dung vừa so | `AuthorCopyTest`, `AgentRulesTest` |
| 02/01/2027 | Cập nhật | Bản cũ để dở từ bộ cài trước, thiếu file ghi giai đoạn, vẫn cập nhật và quay lại được | `UpdateScriptTest` |
| 02/01/2027 | Giao diện | Nháp: không tự bỏ bản nào, hết chỗ thì báo; đồng hồ máy lùi vẫn giữ được; trần dung lượng tính đủ; màn khóa trả lời như nhau | `KeepWorkTest`, `ApiGateTest`, `frontend/test/draftQueue.test.js` |
| 02/01/2027 | Giao diện | Ý của Claude chưa sửa không chiếm chỗ bản người dùng viết; xem được cả danh sách nháp; khóa thì đóng mọi hộp, ghi chú render được giữ; chép được chữ ở màn khóa | chạy app thật |
| 02/01/2027 | Hết 5 phút | Tắt được cả tiến trình đã mồ côi mà lượt quét chưa kịp thấy (máy quá tải) và tiến trình việc đã xong còn để lại: dùng Job Object của Windows | `JobStopTest` |
| 02/01/2027 | Giao diện | "Xóa bản này" xóa thật đúng bản đã chọn, không xóa được thì báo; đầy 9 bản thì chỉ cách dọn; đang tải nháp thì nói đang tải và không đè chữ vừa gõ | `KeepWorkTest`, chạy app thật |
| 02/01/2027 | Giao diện | ĐỂ NGUYÊN: đang khóa, dự án đã đầy nháp trả lời khác dự án không có; làm giống nhau thì phải báo "đã giữ" khi chưa giữ | chưa có |
| 02/01/2027 | Giao diện | Hộp ghi chú render mở ra là gõ được ngay, không mất chữ đầu | chạy app thật |
| 02/01/2027 | Claude Code | Cài ở thư mục có dấu cách vẫn chạy được mọi bước Claude: lệnh gọi viết đúng quy tắc tham số của Windows; không nhận file .cmd / .bat | `ArgsTest` |
| 02/01/2027 | Bộ cài | Thư mục có chữ ngoài bảng mã Windows (ư, ở, Đ) hoặc dấu ngoặc ")" đứng trước dấu cách / dấu phẩy: bộ cài chặn ngay lúc chọn và nói lý do; bản đang cài ở đó giữ nguyên | bộ cài rỗng cùng mã, chạy im lặng |
| 02/01/2027 | Khóa thoại | Cặp nháy bọc trọn câu thoại không tính là chữ của câu: bước FIX bỏ nháy thì khóa thoại không đòi trả lại nữa | `DialogueLockTest` |
| 02/01/2027 | Claude Code | Máy chưa có Git for Windows: báo rõ trước khi chạy và trong Cài đặt; tìm bash.exe cả khi Git cài ở chỗ khác | `ClaudeCliTest` |
| 02/01/2027 | Claude Code | Bấm Dừng giữa chừng vẫn ghi chi phí đã tốn; nhật ký giữ phần đầu lời từ chối; Claude đọc file được bằng cat, cut trong thư mục phim | `ClaudeCliTest`, `AgentRulesTest` |
| 02/01/2027 | Cập nhật | App ở thư mục mà bộ cài bản mới từ chối thì bấm Cập nhật báo lý do ngay, không im lặng | `UpdateServiceTest` |
| 02/01/2027 | Khóa thoại | Câu có dấu nháy ở đầu và cuối chia qua nhiều shot không bị chặn oan: bản bỏ nháy chỉ để so bằng nhau, tìm mảnh thì dùng bản còn nguyên | `DialogueLockTest` |
| 02/01/2027 | Hết 5 phút | Nhóm tiến trình có sẵn trước khi việc mở tiến trình đầu tiên, và được trả lại Windows khi việc xong và nhóm trống | `JobStopTest` |
| 02/01/2027 | Claude Code | Tham số kết thúc bằng dấu \ rồi xuống dòng vẫn tới đúng; biến môi trường chỉ chỗ Git Bash có nháy bọc hay gõ sai thì vẫn tìm được | `ArgsTest`, `ClaudeCliTest` |
| 02/01/2027 | Giao diện | Đủ 9 bản nháp mà bấm "Dùng bản nháp này" thì không còn báo lỗi giả | chạy app thật |
| 02/01/2027 | Giao diện | Dự án tải lại khi nháp còn đang tải không làm mất chữ IDEA vừa gõ | chạy app thật |
| 02/01/2027 | Bộ cài | Bản đang cài ở thư mục mà bản mới không chạy được: bộ cài cho chọn chỗ khác, chép phim và data sang rồi so lại từng file, giữ nguyên chỗ cũ, dặn đừng gỡ bản cũ và khóa bộ gỡ cũ sau khi chuyển xong; bấm Cập nhật trong app cũ cũng thấy lời báo | `UpdateScriptTest`, bộ cài thật đổi mã app |
| 02/01/2027 | Hết 5 phút | Thư mục tạm của Windows có chữ tiếng Việt thì nhóm tiến trình vẫn dùng được | `JobStopTest` |
| 02/01/2027 | Claude Code | Git cài ở chỗ riêng, không vào PATH: tìm theo chỗ bộ cài Git ghi trong registry, không báo nhầm là chưa có | `ClaudeCliTest` |
